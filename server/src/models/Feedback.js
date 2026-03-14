const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    transaction: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      required: true,
    },
    decision: {
      type: String,
      enum: ['True Alarm', 'False Alarm', 'True Fraud'],
      required: true,
    },
    aiPrediction: {
      type: String,
      enum: ['True Alarm', 'False Alarm', null],
      default: null,
    },
    overrideReason: { type: String },
    analystNotes: { type: String },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

const Feedback = mongoose.model('Feedback', feedbackSchema);

module.exports = { Feedback };

