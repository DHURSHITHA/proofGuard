const { Customer } = require('../models/Customer');
const { Product } = require('../models/Product');
const { Transaction } = require('../models/Transaction');

const DEMO_EXTERNAL_ID = 'TRX-2045';

const demoTransactionPayload = {
  externalId: DEMO_EXTERNAL_ID,
  exporterName: 'Agro Export Ltd',
  importerName: 'Gulf Food Trading',
  productCategory: 'Rice',
  declaredUnitPrice: 887,
  marketUnitPrice: 2.39,
  pricingCurrency: 'INR',
  unitOfMeasure: 'kg',
  route: {
    origin: 'Chennai, India',
    destination: 'Dubai, UAE',
    transit: [],
  },
  amount: 887000,
  riskScore: 92,
  tags: ['Over Invoicing', 'Price anomaly', 'High value'],
  fraudType: 'Over Invoicing',
  explanation:
    'The declared export price is significantly higher than the observed market price, indicating potential over-invoicing.',
};

async function ensureDemoTransaction() {
  let transaction = await Transaction.findOne({ externalId: DEMO_EXTERNAL_ID });
  if (transaction) {
    return transaction;
  }

  let customer = await Customer.findOne({ name: demoTransactionPayload.exporterName });
  if (!customer) {
    customer = await Customer.create({
      name: demoTransactionPayload.exporterName,
      country: 'India',
      sector: 'Agriculture',
    });
  }

  let product = await Product.findOne({ category: demoTransactionPayload.productCategory });
  if (!product) {
    product = await Product.create({
      HS_code: '1006',
      category: demoTransactionPayload.productCategory,
      description: 'Rice exports',
    });
  }

  transaction = await Transaction.create({
    customer: customer._id,
    product: product._id,
    amount: demoTransactionPayload.amount,
    externalId: demoTransactionPayload.externalId,
    exporterName: demoTransactionPayload.exporterName,
    importerName: demoTransactionPayload.importerName,
    declaredUnitPrice: demoTransactionPayload.declaredUnitPrice,
    marketUnitPrice: demoTransactionPayload.marketUnitPrice,
    pricingCurrency: demoTransactionPayload.pricingCurrency,
    unitOfMeasure: demoTransactionPayload.unitOfMeasure,
    route: demoTransactionPayload.route,
    date: new Date(),
    riskScore: demoTransactionPayload.riskScore,
    tags: demoTransactionPayload.tags,
    fraudType: demoTransactionPayload.fraudType,
    explanation: demoTransactionPayload.explanation,
  });

  return transaction;
}

module.exports = {
  DEMO_EXTERNAL_ID,
  demoTransactionPayload,
  ensureDemoTransaction,
};
