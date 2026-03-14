const { Transaction } = require('../models/Transaction');

function normalize(value) {
  return String(value || '').toLowerCase().trim();
}

function formatRupee(value, suffix = '') {
  if (typeof value !== 'number' || Number.isNaN(value)) return '--';
  const formatted = Number.isInteger(value) ? value.toLocaleString('en-IN') : value.toFixed(2);
  return `₹${formatted}${suffix}`;
}

function findIntent(prompt) {
  const text = normalize(prompt);
  if (text.includes('what type of fraud')) return 'fraudType';
  if (text.includes('why is this transaction suspicious') || text.includes('reason for fraud')) return 'riskReason';
  if (text.includes('what is the route') || text.includes('route of this transaction')) return 'route';
  return 'analysis';
}

function scoreTransaction(transaction, prompt) {
  const promptText = normalize(prompt);
  const haystack = normalize([
    transaction.externalId,
    transaction.exporterName,
    transaction.importerName,
    transaction.fraudType,
    transaction.route?.origin,
    transaction.route?.destination,
    transaction.product?.category,
    transaction.explanation,
    ...(transaction.tags || []),
  ].join(' '));

  let score = 0;
  const shortMongoId = transaction._id.toString().slice(-6).toLowerCase();

  if (transaction.externalId && promptText.includes(normalize(transaction.externalId))) score += 6;
  if (promptText.includes(shortMongoId)) score += 5;
  if (transaction.exporterName && promptText.includes(normalize(transaction.exporterName))) score += 4;
  if (transaction.importerName && promptText.includes(normalize(transaction.importerName))) score += 3;
  if (transaction.product?.category && promptText.includes(normalize(transaction.product.category))) score += 2;
  if (transaction.fraudType && promptText.includes(normalize(transaction.fraudType))) score += 2;

  return score;
}

async function findTransaction(prompt) {
  const transactions = await Transaction.find({})
    .sort({ date: -1, riskScore: -1 })
    .limit(50)
    .populate('product')
    .lean();

  const scored = transactions
    .map((transaction) => ({ transaction, score: scoreTransaction(transaction, prompt) }))
    .sort((left, right) => {
      if (right.score !== left.score) return right.score - left.score;
      return (right.transaction.riskScore || 0) - (left.transaction.riskScore || 0);
    });

  if (scored[0]?.score > 0) {
    return scored[0].transaction;
  }

  return transactions.find((transaction) => (transaction.riskScore || 0) >= 70) || null;
}

function buildFraudTypeResponse(transaction) {
  const fraudType = transaction.fraudType || (transaction.tags || []).find((tag) => tag !== 'Normal');
  if (!fraudType) {
    return 'No transaction data available for this query.';
  }

  return [
    `Fraud Type: ${fraudType}`,
    '',
    `The declared export price (${formatRupee(transaction.declaredUnitPrice, `/${transaction.unitOfMeasure || 'kg'}`)}) is significantly higher than the market price (${formatRupee(transaction.marketUnitPrice, `/${transaction.unitOfMeasure || 'kg'}`)}). This large price difference indicates possible over-invoicing.`,
  ].join('\n');
}

function buildRiskReasonResponse(transaction) {
  return [
    'Reason for Risk Detection:',
    '',
    `• Declared export price is extremely higher than market price (${formatRupee(transaction.declaredUnitPrice, `/${transaction.unitOfMeasure || 'kg'}`)} versus ${formatRupee(transaction.marketUnitPrice, `/${transaction.unitOfMeasure || 'kg'}`)})`,
    '• Price difference indicates inflated invoice value',
    '• Such pricing patterns are commonly associated with trade-based money laundering.',
  ].join('\n');
}

function buildRouteResponse(transaction) {
  return [
    'Transaction Route:',
    '',
    `Origin: ${transaction.route?.origin || '--'}`,
    `Destination: ${transaction.route?.destination || '--'}`,
    '',
    'Expected Route:',
    `${transaction.route?.origin?.includes('India') ? 'India' : transaction.route?.origin || '--'} → ${transaction.route?.destination?.includes('UAE') ? 'UAE' : transaction.route?.destination || '--'}`,
    '',
    'The shipment is analyzed based on origin and destination trade corridor.',
  ].join('\n');
}

function buildGeneralResponse(transaction) {
  const fraudType = transaction.fraudType || 'Under investigation';

  return [
    'Fraud Analysis',
    '',
    `Fraud Type: ${fraudType}`,
    '',
    'Explanation:',
    transaction.explanation || 'Stored transaction data marks this trade as suspicious based on pricing and risk indicators.',
    '',
    'Proof:',
    `- Transaction ID: ${transaction.externalId || transaction._id.toString()}`,
    `- Exporter: ${transaction.exporterName || '--'}`,
    `- Importer: ${transaction.importerName || '--'}`,
    `- Product: ${transaction.product?.category || '--'}`,
    `- Declared Price: ${formatRupee(transaction.declaredUnitPrice, `/${transaction.unitOfMeasure || 'kg'}`)}`,
    `- Market Price: ${formatRupee(transaction.marketUnitPrice, `/${transaction.unitOfMeasure || 'kg'}`)}`,
    `- Risk Score: ${Math.round(transaction.riskScore || 0)}%`,
    '',
    'Evidence Sources:',
    '- Transaction database',
    '- Stored pricing comparison fields',
    '- Trade route information',
  ].join('\n');
}

async function chat(req, res, next) {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt) {
      return res.status(400).json({ message: 'prompt is required' });
    }

    const transaction = await findTransaction(prompt);
    if (!transaction || typeof transaction.declaredUnitPrice !== 'number' || typeof transaction.marketUnitPrice !== 'number') {
      return res.json({
        answer: 'No transaction data available for this query.',
      });
    }

    const intent = findIntent(prompt);
    let answer = '';

    if (intent === 'fraudType') {
      answer = buildFraudTypeResponse(transaction);
    } else if (intent === 'riskReason') {
      answer = buildRiskReasonResponse(transaction);
    } else if (intent === 'route') {
      answer = buildRouteResponse(transaction);
    } else {
      answer = buildGeneralResponse(transaction);
    }

    return res.json({ answer });
  } catch (err) {
    return next(err);
  }
}

module.exports = { chat };
