const zlib = require('zlib');
const { Transaction } = require('../models/Transaction');

function routeSignature(route = {}) {
  const transit = Array.isArray(route.transit) ? route.transit.join('>') : '';
  return [route.origin || '', transit, route.destination || ''].join('>');
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function normalizeWhitespace(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .trim();
}

function uniqueStrings(values) {
  const seen = new Set();
  return values.filter((value) => {
    const normalized = normalizeWhitespace(value).toLowerCase();
    if (!normalized || seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

function parseMoney(rawValue) {
  const cleaned = String(rawValue || '').replace(/[^0-9.]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatMoney(value) {
  return `$${Math.round(Number(value || 0)).toLocaleString()}`;
}

function decodePdfAscii85(input) {
  const text = String(input || '').replace(/\s+/g, '');
  const bytes = [];
  let group = [];

  for (const char of text) {
    if (char === '~') break;
    if (char === 'z' && group.length === 0) {
      bytes.push(0, 0, 0, 0);
      continue;
    }

    group.push(char);
    if (group.length < 5) {
      continue;
    }

    let value = 0;
    for (const item of group) {
      value = (value * 85) + (item.charCodeAt(0) - 33);
    }
    bytes.push((value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255);
    group = [];
  }

  if (group.length > 0) {
    const padding = 5 - group.length;
    while (group.length < 5) {
      group.push('u');
    }

    let value = 0;
    for (const item of group) {
      value = (value * 85) + (item.charCodeAt(0) - 33);
    }

    const tail = [(value >>> 24) & 255, (value >>> 16) & 255, (value >>> 8) & 255, value & 255];
    bytes.push(...tail.slice(0, 4 - padding));
  }

  return Buffer.from(bytes);
}

function decodePdfStreams(buffer) {
  const pdfText = buffer.toString('latin1');
  const streamPattern = /stream\r?\n([\s\S]*?)endstream/g;
  const decodedChunks = [];
  let match = streamPattern.exec(pdfText);

  while (match) {
    const rawChunk = match[1];
    try {
      const ascii85 = decodePdfAscii85(rawChunk);
      decodedChunks.push(zlib.inflateSync(ascii85).toString('latin1'));
    } catch (err) {
      decodedChunks.push(rawChunk);
    }
    match = streamPattern.exec(pdfText);
  }

  return decodedChunks.join('\n');
}

function unescapePdfString(value) {
  return value
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\n/g, ' ')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\\/g, '\\');
}

function extractTextFromPdfBuffer(buffer) {
  const decoded = decodePdfStreams(buffer);
  const chunks = [];
  const textPattern = /\(([^()]*)\)\s*Tj|\[(.*?)\]\s*TJ/g;
  let match = textPattern.exec(decoded);

  while (match) {
    if (match[1]) {
      chunks.push(unescapePdfString(match[1]));
    }
    if (match[2]) {
      const nested = [...match[2].matchAll(/\(([^()]*)\)/g)];
      nested.forEach((item) => chunks.push(unescapePdfString(item[1])));
    }
    match = textPattern.exec(decoded);
  }

  return normalizeWhitespace(chunks.join(' '));
}

function unzipStoredFile(buffer, targetName) {
  let offset = 0;

  while (offset + 30 <= buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) {
      offset += 1;
      continue;
    }

    const compression = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const fileNameLength = buffer.readUInt16LE(offset + 26);
    const extraLength = buffer.readUInt16LE(offset + 28);
    const fileName = buffer
      .slice(offset + 30, offset + 30 + fileNameLength)
      .toString('utf8');
    const dataStart = offset + 30 + fileNameLength + extraLength;
    const dataEnd = dataStart + compressedSize;

    if (fileName === targetName) {
      const fileData = buffer.slice(dataStart, dataEnd);
      if (compression === 0) {
        return fileData;
      }
      if (compression === 8) {
        return zlib.inflateRawSync(fileData);
      }
    }

    offset = dataEnd;
  }

  return Buffer.alloc(0);
}

function extractTextFromDocxBuffer(buffer) {
  try {
    const xml = unzipStoredFile(buffer, 'word/document.xml').toString('utf8');
    return normalizeWhitespace(
      xml
        .replace(/<\/w:p>/g, '\n')
        .replace(/<w:tab\/>/g, ' ')
        .replace(/<[^>]+>/g, ' ')
    );
  } catch (err) {
    return '';
  }
}

function extractDocumentText(buffer, mimeType, fileName) {
  const safeMimeType = String(mimeType || '').toLowerCase();
  const lowerName = String(fileName || '').toLowerCase();

  if (safeMimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return extractTextFromPdfBuffer(buffer);
  }

  if (
    safeMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lowerName.endsWith('.docx')
  ) {
    return extractTextFromDocxBuffer(buffer);
  }

  if (safeMimeType.startsWith('text/') || lowerName.endsWith('.csv')) {
    return normalizeWhitespace(buffer.toString('utf8'));
  }

  return '';
}

function extractAmountsFromText(text) {
  const matches = [
    ...text.matchAll(/(?:invoice(?: value)?|declared value|total amount|amount|price|shipment value)[^0-9]{0,20}([0-9][0-9,]*(?:\.\d{1,2})?)/gi),
  ];

  return uniqueStrings(matches.map((item) => item[1]))
    .map(parseMoney)
    .filter((value) => Number.isFinite(value));
}

function extractNamedField(text, labels) {
  for (const label of labels) {
    const pattern = new RegExp(`${label}\\s*[:\\-]\\s*([a-z0-9 ,./()_-]{2,60})`, 'i');
    const match = text.match(pattern);
    if (match) {
      return normalizeWhitespace(match[1]);
    }
  }
  return '';
}

function compareNames(left, right) {
  const a = normalizeWhitespace(left).toLowerCase();
  const b = normalizeWhitespace(right).toLowerCase();
  if (!a || !b) return false;
  return a.includes(b) || b.includes(a);
}

function summarizeText(text) {
  const trimmed = normalizeWhitespace(text);
  return trimmed.slice(0, 280);
}

async function deriveRiskReasonsFromDocument(transaction, documentText) {
  const transactionId = transaction._id;
  const customerId = transaction.customer?._id || transaction.customer;
  const productId = transaction.product?._id || transaction.product;
  const currentAmount = Number(transaction.amount || 0);
  const currentDate = transaction.date ? new Date(transaction.date) : new Date();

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

  const reasons = [];
  const lowerText = documentText.toLowerCase();
  const extractedAmounts = extractAmountsFromText(documentText);
  const declaredAmount = extractedAmounts[0] || null;
  const historicalAverage = average(pairHistory.map((item) => Number(item.amount || 0)).filter(Boolean));
  const customerAverage = average(customerHistory.map((item) => Number(item.amount || 0)).filter(Boolean));

  if (extractedAmounts.length >= 3) {
    const increasing = extractedAmounts.slice(0, 3).every((value, index, arr) => (
      index === 0 || value > arr[index - 1]
    ));
    if (increasing) {
      reasons.push('Price gradually increasing compared to previous values listed in the uploaded document.');
    }
  }

  if (declaredAmount && currentAmount > 0) {
    const deltaRatio = Math.abs(declaredAmount - currentAmount) / currentAmount;
    if (deltaRatio >= 0.1) {
      reasons.push(
        `The uploaded document shows ${formatMoney(declaredAmount)}, which differs from the recorded transaction amount of ${formatMoney(currentAmount)}.`
      );
    }
  }

  if (declaredAmount && historicalAverage > 0 && declaredAmount > historicalAverage * 1.35) {
    reasons.push(
      `Abnormal transaction amount compared with historical trade values: the uploaded document shows ${formatMoney(declaredAmount)}, above the historical average of ${formatMoney(historicalAverage)}.`
    );
  }

  if (customerAverage > 0 && currentAmount > customerAverage * 1.45) {
    reasons.push(
      `The uploaded document supports an abnormal transaction amount because this shipment is significantly above the customer's recent average of ${formatMoney(customerAverage)}.`
    );
  }

  const declaredOrigin = extractNamedField(documentText, ['origin', 'port of loading', 'ship from']);
  const declaredDestination = extractNamedField(documentText, ['destination', 'port of discharge', 'ship to']);
  const declaredTransit = extractNamedField(documentText, ['transit', 'via', 'routing']);

  if (
    declaredOrigin &&
    transaction.route?.origin &&
    !compareNames(declaredOrigin, transaction.route.origin)
  ) {
    reasons.push(
      `Suspicious routing path detected: the uploaded document references origin ${declaredOrigin}, while the transaction record shows ${transaction.route.origin}.`
    );
  }

  if (
    declaredDestination &&
    transaction.route?.destination &&
    !compareNames(declaredDestination, transaction.route.destination)
  ) {
    reasons.push(
      `Suspicious routing path detected: the uploaded document references destination ${declaredDestination}, while the transaction record shows ${transaction.route.destination}.`
    );
  }

  if (
    declaredTransit &&
    transaction.route?.transit?.length &&
    !transaction.route.transit.some((item) => compareNames(item, declaredTransit))
  ) {
    reasons.push(
      `The uploaded document references routing via ${declaredTransit}, which is inconsistent with the stored transit path for this shipment.`
    );
  }

  const documentCounterparty = extractNamedField(documentText, [
    'buyer',
    'seller',
    'consignee',
    'counterparty',
    'importer',
    'exporter',
  ]);

  if (
    documentCounterparty &&
    transaction.customer?.name &&
    !compareNames(documentCounterparty, transaction.customer.name)
  ) {
    reasons.push(
      `Unusual trading partner or counterparty: the uploaded document references ${documentCounterparty}, which does not match the transaction customer ${transaction.customer.name}.`
    );
  }

  if (lowerText.includes('over-invoic')) {
    reasons.push('Possible over-invoicing detected from terminology present in the uploaded document.');
  }

  if (lowerText.includes('under-invoic')) {
    reasons.push('Possible under-invoicing detected from terminology present in the uploaded document.');
  }

  if (lowerText.includes('reroute') || lowerText.includes('transshipment') || lowerText.includes('diversion')) {
    reasons.push('The uploaded document mentions rerouting or transshipment activity, which increases routing risk.');
  }

  if (customerHistory.length >= 3) {
    const routeCounts = new Map();
    customerHistory.forEach((item) => {
      const sig = routeSignature(item.route);
      routeCounts.set(sig, (routeCounts.get(sig) || 0) + 1);
    });
    const currentRoute = routeSignature(transaction.route);
    const mostCommon = [...routeCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (mostCommon && mostCommon[0] !== currentRoute) {
      reasons.push('Unusual trade route compared to historical patterns for this customer.');
    }
  }

  if (!reasons.length && documentText) {
    reasons.push(
      'The uploaded document was processed, but it did not expose a strong mismatch beyond the current transaction record and historical baseline.'
    );
  }

  if (!reasons.length && !documentText) {
    reasons.push(
      'The uploaded document did not contain machine-readable text in the current backend environment, so no document-derived risk reason could be extracted automatically.'
    );
  }

  return uniqueStrings(reasons);
}

async function analyzeUploadedTransactionDocument({
  transaction,
  uploadedFileName,
  mimeType,
  contentBuffer,
}) {
  const documentText = extractDocumentText(contentBuffer, mimeType, uploadedFileName);
  const riskReasons = await deriveRiskReasonsFromDocument(transaction, documentText);
  const aiPrediction = riskReasons.some((reason) => {
    const text = String(reason).toLowerCase();
    return !text.includes('did not contain machine-readable text')
      && !text.includes('did not expose a strong mismatch');
  })
    ? 'True Alarm'
    : 'False Alarm';

  return {
    uploadedFileName,
    riskReasons,
    aiPrediction,
    extractedSummary: summarizeText(documentText),
    createdAt: new Date(),
  };
}

module.exports = {
  analyzeUploadedTransactionDocument,
  extractDocumentText,
};
