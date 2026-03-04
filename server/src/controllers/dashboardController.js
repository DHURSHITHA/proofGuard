const mongoose = require('mongoose');
const { Transaction } = require('../models/Transaction');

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
      { 'route.origin': rx },
      { 'route.destination': rx },
      { 'route.transit': rx },
      { customerName: rx },
      { customerCountry: rx },
      { productCategory: rx },
      { productHS: rx },
      { tags: rx },
    ],
  };
}

async function getOverview(req, res, next) {
  try {
    const q = req.query.q;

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
          customerName: '$customerDoc.name',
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

    const isAnomaly = (t) => (t.riskScore || 0) >= 70 || (t.tags || []).some((x) => x !== 'Normal');

    const totalTradesMonth = monthTxns.length;
    const totalTradesToday = todayTxns.length;

    const anomaliesToday = todayTxns.filter(isAnomaly).length;
    const highRiskToday = todayTxns.filter((t) => (t.riskScore || 0) >= 70).length;

    const distBase = monthTxns.length || 1;
    const low = monthTxns.filter((t) => (t.riskScore || 0) < 40).length;
    const med = monthTxns.filter((t) => (t.riskScore || 0) >= 40 && (t.riskScore || 0) < 70).length;
    const high = monthTxns.filter((t) => (t.riskScore || 0) >= 70).length;

    const summary = {
      totalTradesToday,
      totalTradesMonth,
      anomaliesToday,
      highRiskToday,
      riskDistribution: {
        low: Math.round((low / distBase) * 100),
        medium: Math.round((med / distBase) * 100),
        high: Math.round((high / distBase) * 100),
      },
    };

    return res.json({
      summary,
      topHighRisk: result?.topHighRisk || [],
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getOverview };

