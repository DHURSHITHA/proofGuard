require('dotenv').config();
const connectDb = require('../config/db');
const { User } = require('../models/User');
const { Customer } = require('../models/Customer');
const { Product } = require('../models/Product');
const { Route } = require('../models/Route');
const { Transaction } = require('../models/Transaction');
const { Feedback } = require('../models/Feedback');
const { Report } = require('../models/Report');

async function seed() {
  await connectDb(process.env.MONGO_URI);

  // Clear collections for repeatable seed
  await Promise.all([
    User.deleteMany({}),
    Customer.deleteMany({}),
    Product.deleteMany({}),
    Route.deleteMany({}),
    Transaction.deleteMany({}),
    Feedback.deleteMany({}),
    Report.deleteMany({}),
  ]);

  // Users (passwords derived from your dummy data, but stored securely)
  const users = await User.insertMany([
    {
      username: 'bank_analyst',
      passwordHash: await User.hashPassword('123'),
      role: 'Investigator',
      mode: 'Banking',
    },
    {
      username: 'customs_officer',
      passwordHash: await User.hashPassword('456'),
      role: 'Investigator',
      mode: 'Customs',
    },
    {
      username: 'corporate_manager',
      passwordHash: await User.hashPassword('789'),
      role: 'ComplianceOfficer',
      mode: 'Corporate',
    },
    {
      username: 'admin',
      passwordHash: await User.hashPassword('admin123!'),
      role: 'Admin',
      mode: 'Banking',
    },
  ]);

  const [bankAnalyst] = users;

  const customers = await Customer.insertMany([
    { name: 'ABC Exports Ltd', country: 'India', sector: 'Textiles' },
    { name: 'Global Traders Inc', country: 'USA', sector: 'Electronics' },
  ]);

  const products = await Product.insertMany([
    { HS_code: '5201', category: 'Cotton', description: 'Raw cotton bales' },
    { HS_code: '8471', category: 'Computers', description: 'Laptops and desktops' },
  ]);

  await Route.insertMany([
    { origin_country: 'India', destination_country: 'USA', transit_countries: ['Singapore'] },
    { origin_country: 'China', destination_country: 'Germany', transit_countries: [] },
  ]);

  const [cust1, cust2] = customers;
  const [prod1, prod2] = products;

  const transactions = await Transaction.insertMany([
    {
      customer: cust1._id,
      product: prod1._id,
      amount: 50000,
      route: { origin: 'India', destination: 'USA', transit: ['Singapore'] },
      date: new Date('2026-03-01T00:00:00.000Z'),
      riskScore: 85,
      tags: ['Over-invoicing'],
      explanation: 'Price 40% higher than historical average for cotton exports.',
    },
    {
      customer: cust2._id,
      product: prod2._id,
      amount: 200000,
      route: { origin: 'China', destination: 'Germany', transit: [] },
      date: new Date('2026-03-02T00:00:00.000Z'),
      riskScore: 20,
      tags: ['Normal'],
      explanation: 'Transaction within expected price range.',
    },
  ]);

  const [txn1, txn2] = transactions;

  await Feedback.insertMany([
    {
      transaction: txn1._id,
      decision: 'True Fraud',
      analystNotes: 'Unusual pricing compared to last 5 years.',
      createdBy: bankAnalyst._id,
    },
    {
      transaction: txn2._id,
      decision: 'False Alarm',
      analystNotes: 'Price matches market average.',
      createdBy: bankAnalyst._id,
    },
  ]);

  await Report.insertMany([
    {
      generatedBy: bankAnalyst._id,
      date: new Date('2026-03-03T00:00:00.000Z'),
      scope: 'Country: India',
      summary: {
        total_trades: 120,
        anomalies_detected: 15,
        high_risk_transactions: [txn1._id],
      },
      exportFormat: 'PDF',
    },
  ]);

  // eslint-disable-next-line no-console
  console.log('Seed complete.');
  process.exit(0);
}

seed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Seed failed', err);
  process.exit(1);
});

