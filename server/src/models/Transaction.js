const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    amount: { type: Number, required: true },
    route: {
      origin: { type: String, required: true },
      destination: { type: String, required: true },
      transit: [{ type: String }],
    },
    date: { type: Date, required: true },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    tags: [{ type: String }],
    explanation: { type: String },
  },
  { timestamps: true }
);

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = { Transaction };

