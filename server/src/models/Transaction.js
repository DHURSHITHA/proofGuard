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
    externalId: { type: String, trim: true, index: true },
    exporterName: { type: String, trim: true },
    importerName: { type: String, trim: true },
    declaredUnitPrice: { type: Number },
    marketUnitPrice: { type: Number },
    pricingCurrency: { type: String, trim: true, default: 'INR' },
    unitOfMeasure: { type: String, trim: true, default: 'kg' },
    fraudType: { type: String, trim: true },
    route: {
      origin: { type: String, required: true },
      destination: { type: String, required: true },
      transit: [{ type: String }],
    },
    date: { type: Date, required: true },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    tags: [{ type: String }],
    explanation: { type: String },
    attachments: [
      {
        originalName: { type: String, required: true },
        storedName: { type: String, required: true },
        mimeType: { type: String, required: true },
        size: { type: Number, required: true, min: 0 },
        uploadedAt: { type: Date, default: Date.now },
        uploadedBy: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
      },
    ],
  },
  { timestamps: true }
);

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = { Transaction };

