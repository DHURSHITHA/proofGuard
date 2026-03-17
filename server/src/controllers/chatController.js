const TRANSACTION_RECORD = {
  transactionId: '7950c9',
  customer: 'Agro Export Ltd',
  product: 'Rice (1006)',
  country: 'India',
  amount: '$887,000',
  route: 'Chennai, India → Dubai, UAE',
  date: 'March 14, 2026 at 12:14:13 AM',
  fraudReason:
    'The declared export price is significantly higher than the observed market price.',
};

const PREDEFINED_RESPONSES = new Map([
  ['what is the transaction id?', `The transaction ID is ${TRANSACTION_RECORD.transactionId}.`],
  [
    'which company initiated the transaction?',
    `The transaction was initiated by ${TRANSACTION_RECORD.customer}.`,
  ],
  [
    'what product is involved in this trade?',
    `The product involved in this transaction is ${TRANSACTION_RECORD.product}.`,
  ],
  ['what is the transaction amount?', `The transaction amount is ${TRANSACTION_RECORD.amount}.`],
  ['what is the shipment route?', `The shipment route is ${TRANSACTION_RECORD.route}.`],
  [
    'why was this transaction flagged?',
    `This transaction was flagged because ${TRANSACTION_RECORD.fraudReason}`,
  ],
  ['what type of fraud is suspected?', 'The suspected fraud type is Over-Invoicing.'],
  ['which country exported the goods?', `The exporting country is ${TRANSACTION_RECORD.country}.`],
  [
    'when did this transaction occur?',
    `The transaction occurred on ${TRANSACTION_RECORD.date}.`,
  ],
  [
    'what anomaly was detected?',
    'A price anomaly was detected where the export price is higher than the market price.',
  ],
]);

function normalizeQuestion(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

async function chat(req, res, next) {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt) {
      return res.status(400).json({ message: 'prompt is required' });
    }

    const normalizedPrompt = normalizeQuestion(prompt);
    const answer =
      PREDEFINED_RESPONSES.get(normalizedPrompt) ||
      'Sorry, I could not find information related to that question. If you provide more details about the transaction, I can try to answer using the model.';

    return res.json({ answer });
  } catch (err) {
    return next(err);
  }
}

module.exports = { chat };
