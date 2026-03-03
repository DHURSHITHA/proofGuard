const { Transaction } = require('../models/Transaction');

async function getCountryDetail(req, res, next) {
  try {
    const code = String(req.params.code || '').trim();
    if (!code) {
      return res.status(400).json({ message: 'Country code is required' });
    }

    const txns = await Transaction.find({
      $or: [{ 'route.origin': code }, { 'route.destination': code }],
    })
      .sort({ date: -1 })
      .limit(200);

    const anomalies = txns.filter((t) => (t.riskScore || 0) >= 70);

    const anomalyHighlights = anomalies.slice(0, 6).map((t) => ({
      id: t._id,
      title: `High risk trade (${Math.round(t.riskScore)}/100)`,
      description:
        t.explanation ||
        'Detected unusual trade characteristics based on model signals.',
    }));

    return res.json({
      country: code,
      totals: {
        transactionsConsidered: txns.length,
        anomalies: anomalies.length,
      },
      anomalyHighlights,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { getCountryDetail };

