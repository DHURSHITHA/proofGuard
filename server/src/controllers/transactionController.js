const { Transaction } = require('../models/Transaction');
const { Customer } = require('../models/Customer');
const { Product } = require('../models/Product');
const { scoreTransactionDraft } = require('../services/riskScoringService');
const { analyzeUploadedTransactionDocument } = require('../services/aiExplainableInsightsService');
const { storeSessionAttachment } = require('../utils/attachmentStorage');
const {
  getTransactionSession,
  setTransactionSession,
  clearTransactionSession,
} = require('../services/transactionAnalysisSessionService');

function toDate(value) {
  const d = new Date(value);
  // eslint-disable-next-line no-restricted-globals
  return isNaN(d.getTime()) ? null : d;
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id)
      .populate('customer')
      .populate('product');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    return res.json({
      transaction: {
        ...transaction.toObject(),
        aiInsights: [],
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function createTransaction(req, res, next) {
  try {
    const { customerId, productId, amount, route, date } = req.body;

    if (!customerId || !productId || typeof amount !== 'number' || !route?.origin || !route?.destination || !date) {
      return res.status(400).json({
        message:
          'Invalid payload. Required: customerId, productId, amount (number), route.origin, route.destination, date',
      });
    }

    const customer = await Customer.findById(customerId);
    const product = await Product.findById(productId);
    if (!customer || !product) {
      return res.status(400).json({ message: 'Invalid customerId or productId' });
    }

    const parsedDate = toDate(date);
    if (!parsedDate) {
      return res.status(400).json({ message: 'Invalid date' });
    }

    const scoring = scoreTransactionDraft({
      amount,
      route,
      productCategory: product.category,
    });

    const transaction = await Transaction.create({
      customer: customer._id,
      product: product._id,
      amount,
      route: {
        origin: String(route.origin).trim(),
        destination: String(route.destination).trim(),
        transit: Array.isArray(route.transit) ? route.transit.map((t) => String(t).trim()) : [],
      },
      date: parsedDate,
      riskScore: scoring.riskScore,
      tags: scoring.tags,
      explanation: scoring.explanation,
    });

    return res.status(201).json({ transactionId: transaction._id });
  } catch (err) {
    return next(err);
  }
}

async function rescoreTransaction(req, res, next) {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id).populate('product');
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const scoring = scoreTransactionDraft({
      amount: transaction.amount,
      route: transaction.route,
      productCategory: transaction.product?.category,
    });

    transaction.riskScore = scoring.riskScore;
    transaction.tags = scoring.tags;
    transaction.explanation = scoring.explanation;
    await transaction.save();

    return res.json({
      transaction: {
        _id: transaction._id,
        riskScore: transaction.riskScore,
        tags: transaction.tags,
        explanation: transaction.explanation,
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadAttachment(req, res, next) {
  try {
    const { id } = req.params;
    const { fileName, mimeType, contentBase64 } = req.body;

    if (!fileName || !mimeType || !contentBase64) {
      return res.status(400).json({
        message: 'fileName, mimeType, and contentBase64 are required.',
      });
    }

    const transaction = await Transaction.findById(id)
      .populate('customer')
      .populate('product');
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    clearTransactionSession(req.user.id, transaction._id);

    let attachment;
    try {
      attachment = storeSessionAttachment({
        userId: req.user.id,
        transactionId: transaction._id,
        fileName,
        mimeType,
        contentBase64,
      });
    } catch (err) {
      return res.status(400).json({ message: err.message });
    }

    const insight = await analyzeUploadedTransactionDocument({
      transaction,
      uploadedFileName: attachment.originalName,
      mimeType: attachment.mimeType,
      contentBuffer: attachment.buffer,
    });

    setTransactionSession(req.user.id, transaction._id, {
      ...insight,
      tempFilePath: attachment.filePath,
    });

    return res.status(201).json({
      uploadedFileName: attachment.originalName,
      aiPrediction: insight.aiPrediction,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAIInsights(req, res, next) {
  try {
    const { id } = req.params;
    const transaction = await Transaction.findById(id);
    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const latestInsight = getTransactionSession(req.user.id, transaction._id);
    return res.json({
      insight: latestInsight
        ? {
            transactionId: transaction._id,
            uploadedFileName: latestInsight.uploadedFileName,
            riskReasons: latestInsight.riskReasons || [],
            aiPrediction: latestInsight.aiPrediction || null,
            createdAt: latestInsight.createdAt,
          }
        : null,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getById,
  createTransaction,
  rescoreTransaction,
  uploadAttachment,
  getAIInsights,
};

