const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema(
  {
    origin_country: { type: String, required: true, trim: true },
    destination_country: { type: String, required: true, trim: true },
    transit_countries: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

const Route = mongoose.model('Route', routeSchema);

module.exports = { Route };

