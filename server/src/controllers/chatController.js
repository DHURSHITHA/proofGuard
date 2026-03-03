const { Transaction } = require('../models/Transaction');

async function chat(req, res, next) {
  try {
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt) {
      return res.status(400).json({ message: 'prompt is required' });
    }

    // Lightweight "copilot" response that is ML-ready:
    // - searches for country keywords in routes
    // - surfaces high-risk transactions
    const tokens = prompt
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

    const maybeCountry = tokens.find((t) => t.length >= 3);
    const match = maybeCountry
      ? { $or: [{ 'route.origin': new RegExp(maybeCountry, 'i') }, { 'route.destination': new RegExp(maybeCountry, 'i') }] }
      : {};

    const candidates = await Transaction.find(match)
      .sort({ riskScore: -1, date: -1 })
      .limit(5);

    const lines = [];
    lines.push('Here is what I found based on your prompt:');
    if (candidates.length === 0) {
      lines.push('- No matching transactions in the current dataset.');
      lines.push('- Next step: broaden the query (country/product/customer) or upload more transactions.');
    } else {
      lines.push(`- Top ${candidates.length} matching high-risk transactions:`);
      candidates.forEach((t) => {
        lines.push(
          `  - ${t.route?.origin} → ${t.route?.destination} | $${Number(t.amount || 0).toLocaleString()} | risk ${Math.round(t.riskScore || 0)}/100 | tags: ${(t.tags || []).join(', ')}`
        );
      });
      lines.push('- Suggested next steps: open the highest-risk transaction, verify invoice vs historical pricing, validate routing/transit, and add analyst evidence.');
    }

    return res.json({
      answer: lines.join('\n'),
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { chat };

