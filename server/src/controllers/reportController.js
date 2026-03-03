const { Report } = require('../models/Report');
const { Transaction } = require('../models/Transaction');
const { User } = require('../models/User');

function buildTxnMatchFromScope(scope) {
  const text = String(scope || '').trim();
  if (!text) return {};

  // Very lightweight parsing (ML-ready: replace with structured filters later)
  const lower = text.toLowerCase();
  if (lower.startsWith('country:')) {
    const country = text.split(':').slice(1).join(':').trim();
    return {
      $or: [{ 'route.origin': country }, { 'route.destination': country }],
    };
  }
  if (lower.startsWith('product:')) {
    // Product filtering is better done with lookup; keep empty for now
    return {};
  }
  if (lower.startsWith('customer:')) {
    return {};
  }

  return {};
}

async function listReports(req, res, next) {
  try {
    const reports = await Report.find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('generatedBy', 'username');

    return res.json({
      reports: reports.map((r) => ({
        _id: r._id,
        scope: r.scope,
        date: r.date,
        exportFormat: r.exportFormat,
        generatedByName: r.generatedBy?.username || 'System',
      })),
    });
  } catch (err) {
    return next(err);
  }
}

async function createReport(req, res, next) {
  try {
    const { scope, exportFormat } = req.body;
    if (!scope) {
      return res.status(400).json({ message: 'scope is required' });
    }

    const match = buildTxnMatchFromScope(scope);
    const txns = await Transaction.find(match).sort({ date: -1 }).limit(500);

    const anomalies = txns.filter((t) => (t.riskScore || 0) >= 70);
    const highRisk = anomalies.slice(0, 20).map((t) => t._id);

    const report = await Report.create({
      generatedBy: req.user.id,
      date: new Date(),
      scope: String(scope).slice(0, 140),
      summary: {
        total_trades: txns.length,
        anomalies_detected: anomalies.length,
        high_risk_transactions: highRisk,
      },
      exportFormat: exportFormat || 'PDF',
    });

    return res.status(201).json({ reportId: report._id });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listReports,
  createReport,
};

