const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    HS_code: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
  },
  { timestamps: true }
);

const Product = mongoose.model('Product', productSchema);

module.exports = { Product };

