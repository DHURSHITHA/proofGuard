const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    date: { type: Date, required: true },
    scope: { type: String, required: true },
    summary: {
      total_trades: { type: Number, required: true },
      anomalies_detected: { type: Number, required: true },
      high_risk_transactions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' }],
    },
    exportFormat: {
      type: String,
      enum: ['PDF', 'CSV', 'XLSX'],
      default: 'PDF',
    },
  },
  { timestamps: true }
);

const Report = mongoose.model('Report', reportSchema);

module.exports = { Report };

