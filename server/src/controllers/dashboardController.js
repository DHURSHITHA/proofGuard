const { Transaction } = require('../models/Transaction');
const { ensureDemoTransaction } = require('../services/demoTransactionService');

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfMonth(date) {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildSearchMatch(q) {
  if (!q) return null;
  const safe = String(q).trim();
  if (!safe) return null;

  const rx = new RegExp(safe.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  return {
    $or: [
      { externalId: rx },
      { exporterName: rx },
      { importerName: rx },
      { 'route.origin': rx },
      { 'route.destination': rx },
      { 'route.transit': rx },
      { customerName: rx },
      { customerCountry: rx },
      { productCategory: rx },
      { productHS: rx },
      { tags: rx },
      { fraudType: rx },
    ],
  };
}

function formatLatestAlert(transaction) {
  if (!transaction) return null;
  return {
    title: 'New High Risk Transaction',
    message: 'New Transaction Arrived',
    transactionId: transaction.externalId || `TRX-${transaction._id.toString().slice(-4).toUpperCase()}`,
    mongoId: transaction._id,
    exporter: transaction.exporterName || transaction.customerName || '--',
    importer: transaction.importerName || transaction.route?.destination || '--',
    origin: transaction.route?.origin || '--',
    destination: transaction.route?.destination || '--',
    riskLevel: (transaction.riskScore || 0) >= 70 ? 'High' : (transaction.riskScore || 0) >= 40 ? 'Medium' : 'Low',
    riskScore: Math.round(transaction.riskScore || 0),
    timestamp: transaction.date || transaction.createdAt,
    product: transaction.productCategory || '--',
    declaredPrice: transaction.declaredUnitPrice,
    marketPrice: transaction.marketUnitPrice,
    fraudType: transaction.fraudType || (transaction.tags || []).find((tag) => tag !== 'Normal') || 'Under investigation',
  };
}

async function buildOverview(q) {
  const now = new Date();
  const dayStart = startOfDay(now);
  const monthStart = startOfMonth(now);

  const pipeline = [
    {
      $lookup: {
        from: 'customers',
        localField: 'customer',
        foreignField: '_id',
        as: 'customerDoc',
      },
    },
    { $unwind: '$customerDoc' },
    {
      $lookup: {
        from: 'products',
        localField: 'product',
        foreignField: '_id',
        as: 'productDoc',
      },
    },
    { $unwind: '$productDoc' },
    {
      $addFields: {
        customerName: { $ifNull: ['$exporterName', '$customerDoc.name'] },
        customerCountry: '$customerDoc.country',
        productCategory: '$productDoc.category',
        productHS: '$productDoc.HS_code',
      },
    },
  ];

  const searchMatch = buildSearchMatch(q);
  if (searchMatch) {
    pipeline.push({ $match: searchMatch });
  }

  pipeline.push({
    $facet: {
      month: [{ $match: { date: { $gte: monthStart, $lte: now } } }],
      today: [{ $match: { date: { $gte: dayStart, $lte: now } } }],
      topHighRisk: [
        { $sort: { riskScore: -1, date: -1 } },
        { $limit: 10 },
        {
          $project: {
            _id: 1,
            externalId: 1,
            exporterName: 1,
            importerName: 1,
            declaredUnitPrice: 1,
            marketUnitPrice: 1,
            fraudType: 1,
            date: 1,
            amount: 1,
            riskScore: 1,
            tags: 1,
            route: 1,
            customerName: 1,
            productCategory: 1,
          },
        },
      ],
    },
  });

  const [result] = await Transaction.aggregate(pipeline);

  const monthTxns = result?.month || [];
  const todayTxns = result?.today || [];
  const topHighRisk = result?.topHighRisk || [];

  const isAnomaly = (transaction) =>
    (transaction.riskScore || 0) >= 70
    || (transaction.tags || []).some((tag) => tag !== 'Normal');

  const totalTradesMonth = monthTxns.length;
  const totalTradesToday = todayTxns.length;
  const anomaliesToday = todayTxns.filter(isAnomaly).length;
  const highRiskToday = todayTxns.filter((transaction) => (transaction.riskScore || 0) >= 70).length;

  const distBase = monthTxns.length || 1;
  const low = monthTxns.filter((transaction) => (transaction.riskScore || 0) < 40).length;
  const medium = monthTxns.filter(
    (transaction) => (transaction.riskScore || 0) >= 40 && (transaction.riskScore || 0) < 70
  ).length;
  const high = monthTxns.filter((transaction) => (transaction.riskScore || 0) >= 70).length;

  return {
    summary: {
      totalTradesToday,
      totalTradesMonth,
      anomaliesToday,
      highRiskToday,
      riskDistribution: {
        low: Math.round((low / distBase) * 100),
        medium: Math.round((medium / distBase) * 100),
        high: Math.round((high / distBase) * 100),
      },
    },
    topHighRisk,
  };
}

async function getOverview(req, res, next) {
  try {
    const payload = await buildOverview(req.query.q);
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
}

async function triggerLatestAlert(req, res, next) {
  try {
    await ensureDemoTransaction();
    const overview = await buildOverview(req.query.q);
    const latestTransaction = overview.topHighRisk[0] || null;

    return res.json({
      summary: overview.summary,
      topHighRisk: overview.topHighRisk,
      latestAlert: formatLatestAlert(latestTransaction),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOverview,
  triggerLatestAlert,
};
