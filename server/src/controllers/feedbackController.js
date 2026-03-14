const { Feedback } = require('../models/Feedback');
const { Transaction } = require('../models/Transaction');

async function createFeedback(req, res, next) {
  try {
    const {
      transactionId,
      decision,
      analystNotes,
      aiPrediction,
      overrideReason,
    } = req.body;

    if (!transactionId || !decision) {
      return res.status(400).json({ message: 'transactionId and decision are required' });
    }

    const normalizedDecision = decision === 'True Fraud' ? 'True Alarm' : decision;
    if (!['True Alarm', 'False Alarm'].includes(normalizedDecision)) {
      return res.status(400).json({ message: 'Invalid decision' });
    }

    const normalizedPrediction = aiPrediction ? String(aiPrediction) : null;
    const isOverride =
      normalizedPrediction &&
      ['True Alarm', 'False Alarm'].includes(normalizedPrediction) &&
      normalizedPrediction !== normalizedDecision;

    if (isOverride && !String(overrideReason || '').trim()) {
      return res.status(400).json({
        message: 'Override reason is required when the analyst decision differs from the AI prediction.',
      });
    }

    const txn = await Transaction.findById(transactionId);
    if (!txn) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const item = await Feedback.create({
      transaction: txn._id,
      decision: normalizedDecision,
      aiPrediction: normalizedPrediction,
      overrideReason: isOverride ? String(overrideReason).slice(0, 2000) : '',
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

    const trueAlarmCount = items.filter(
      (item) => item.decision === 'True Fraud' || item.decision === 'True Alarm'
    ).length;
    const falseAlarmCount = items.filter((item) => item.decision === 'False Alarm').length;
    const denom = trueAlarmCount + falseAlarmCount || 1;
    const estimatedPrecision = Math.round((trueAlarmCount / denom) * 100);

    return res.json({
      summary: {
        trueFraudCount: trueAlarmCount,
        falseAlarmCount,
        estimatedPrecision,
      },
      items: items.map((item) => ({
        _id: item._id,
        transactionShortId: item.transaction?._id?.toString().slice(-6) || '--',
        decision: item.decision,
        aiPrediction: item.aiPrediction || '',
        overrideReason: item.overrideReason || '',
        analystNotes: item.analystNotes || '',
        analystName: item.createdBy?.username || 'System',
        createdAt: item.createdAt,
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
