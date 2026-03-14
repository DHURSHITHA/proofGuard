const { Transaction } = require('../models/Transaction');

function clamp(num, min, max) {
  return Math.max(min, Math.min(max, num));
}

function scoreTransactionDraft({ amount, route, productCategory }) {
  let score = 10;
  const tags = [];

  if (typeof amount === 'number') {
    if (amount > 150000) {
      score += 35;
      tags.push('High value');
    } else if (amount > 75000) {
      score += 20;
      tags.push('Elevated value');
    }
  }

  if (route?.transit?.length) {
    score += 18;
    tags.push('Abnormal Route');
  }

  const cat = (productCategory || '').toLowerCase();
  if (cat.includes('cotton')) {
    score += 10;
    tags.push('Price anomaly');
  }

  // If no suspicious signals, mark as normal
  if (tags.length === 0) {
    tags.push('Normal');
  }

  score = clamp(score, 0, 100);

  const explanation =
    score >= 70
      ? 'Risk score elevated due to combination of value, routing pattern, and category-level variance compared to baseline.'
      : 'Transaction appears within expected bounds based on basic heuristics. Monitor for new signals.';

  return { riskScore: score, tags, explanation };
}

function routeSignature(route = {}) {
  const transit = Array.isArray(route.transit) ? route.transit.join('>') : '';
  return [route.origin || '', transit, route.destination || ''].join('>');
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function mostCommonRoute(transactions) {
  const counts = new Map();

  transactions.forEach((item) => {
    const sig = routeSignature(item.route);
    counts.set(sig, (counts.get(sig) || 0) + 1);
  });

  let winner = '';
  let max = 0;
  counts.forEach((count, sig) => {
    if (count > max) {
      max = count;
      winner = sig;
    }
  });

  return { signature: winner, count: max };
}

async function generateExplainableInsights(transaction) {
  const transactionId = transaction._id;
  const customerId = transaction.customer?._id || transaction.customer;
  const productId = transaction.product?._id || transaction.product;
  const currentDate = transaction.date ? new Date(transaction.date) : new Date();
  const currentAmount = Number(transaction.amount || 0);

  const [pairHistory, customerHistory] = await Promise.all([
    Transaction.find({
      _id: { $ne: transactionId },
      customer: customerId,
      product: productId,
      date: { $lt: currentDate },
    })
      .sort({ date: 1 })
      .limit(12)
      .lean(),
    Transaction.find({
      _id: { $ne: transactionId },
      customer: customerId,
      date: { $lt: currentDate },
    })
      .sort({ date: -1 })
      .limit(20)
      .lean(),
  ]);

  const insights = [];
  const pairAmounts = pairHistory.map((item) => Number(item.amount || 0)).filter(Boolean);
  const pairAverage = average(pairAmounts);
  const customerAverage = average(
    customerHistory.map((item) => Number(item.amount || 0)).filter(Boolean)
  );

  if (pairHistory.length >= 3) {
    const recent = pairHistory.slice(-3).map((item) => Number(item.amount || 0));
    const steadilyIncreasing = recent.every((value, index) => (
      index === 0 || value > recent[index - 1] * 1.03
    ));

    if (steadilyIncreasing && currentAmount > recent[recent.length - 1] * 1.08) {
      insights.push(
        'Price gradually increased across recent shipments and the latest amount continues that upward pattern, which may indicate over-invoicing.'
      );
    }
  }

  if (customerHistory.length >= 3 && customerAverage > 0 && currentAmount > customerAverage * 1.45) {
    insights.push(
      `Abnormal transaction pattern compared with this counterparty's history: the current shipment value is ${Math.round(
        (currentAmount / customerAverage) * 100
      )}% of the customer's recent average.`
    );
  }

  if (pairHistory.length >= 2 && pairAverage > 0 && currentAmount > pairAverage * 1.35) {
    insights.push(
      `Large transaction value is inconsistent with previous shipments for the same customer and product, exceeding the historical average by ${Math.round(
        ((currentAmount - pairAverage) / pairAverage) * 100
      )}%.`
    );
  }

  if (customerHistory.length >= 3) {
    const usualRoute = mostCommonRoute(customerHistory);
    const currentRoute = routeSignature(transaction.route);
    if (usualRoute.signature && currentRoute !== usualRoute.signature) {
      insights.push(
        'Unusual routing path compared with the customer\'s standard logistics route, including a route signature not seen in most recent shipments.'
      );
    }
  }

  if (customerHistory.length >= 4) {
    const recentDestinations = customerHistory
      .slice(0, 5)
      .map((item) => item.route?.destination)
      .filter(Boolean);
    const dominantDestination = recentDestinations[0];
    const mostlySameDestination =
      dominantDestination &&
      recentDestinations.filter((item) => item === dominantDestination).length >= 4;

    if (
      mostlySameDestination &&
      transaction.route?.destination &&
      transaction.route.destination !== dominantDestination
    ) {
      insights.push(
        `Sudden change in trading partner or counterparty profile: recent shipments from this customer typically moved to ${dominantDestination}, but this transaction targets ${transaction.route.destination}.`
      );
    }
  }

  if (!insights.length && Array.isArray(transaction.tags) && transaction.tags.length) {
    insights.push(
      `Backend risk scoring highlighted ${transaction.tags.join(', ').toLowerCase()} as the primary drivers for this high-risk flag.`
    );
  }

  if (!insights.length && transaction.explanation) {
    insights.push(transaction.explanation);
  }

  return insights;
}

module.exports = {
  generateExplainableInsights,
  scoreTransactionDraft,
};

