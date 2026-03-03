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

module.exports = {
  scoreTransactionDraft,
};

