const { Feedback } = require('../models/Feedback');
const { Transaction } = require('../models/Transaction');

async function createFeedback(req, res, next) {
  try {
    const { transactionId, decision, analystNotes } = req.body;

    if (!transactionId || !decision) {
      return res.status(400).json({ message: 'transactionId and decision are required' });
    }

    if (!['True Fraud', 'False Alarm'].includes(decision)) {
      return res.status(400).json({ message: 'Invalid decision' });
    }

    const txn = await Transaction.findById(transactionId);
    if (!txn) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const item = await Feedback.create({
      transaction: txn._id,
      decision,
      analystNotes: analystNotes ? String(analystNotes).slice(0, 2000) : '',
      createdBy: req.user?.id,
    });

    return res.status(201).json({ feedbackId: item._id });
  } catch (err) {
    return next(err);
  }
}

async function listFeedback(req, res, next) {
  try {
    const items = await Feedback.find({})
      .sort({ createdAt: -1 })
      .limit(200)
      .populate('createdBy', 'username')
      .populate('transaction', '_id');

    const trueFraudCount = items.filter((i) => i.decision === 'True Fraud').length;
    const falseAlarmCount = items.filter((i) => i.decision === 'False Alarm').length;
    const denom = trueFraudCount + falseAlarmCount || 1;
    const estimatedPrecision = Math.round((trueFraudCount / denom) * 100);

    return res.json({
      summary: {
        trueFraudCount,
        falseAlarmCount,
        estimatedPrecision,
      },
      items: items.map((i) => ({
        _id: i._id,
        transactionShortId: i.transaction?._id?.toString().slice(-6) || '—',
        decision: i.decision,
        analystNotes: i.analystNotes || '',
        analystName: i.createdBy?.username || 'System',
        createdAt: i.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createFeedback,
  listFeedback,
};

