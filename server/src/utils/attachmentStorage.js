const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const uploadRoot = path.resolve(__dirname, '../../uploads/transactions');
const sessionUploadRoot = path.resolve(__dirname, '../../uploads/session-transactions');

const allowedMimeTypes = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const extensionMimeTypes = {
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

function sanitizeFileName(name) {
  const base = path.basename(String(name || 'document'));
  return base.replace(/[^a-zA-Z0-9._-]/g, '_');
}

function ensureUploadDir(transactionId) {
  const dir = path.join(uploadRoot, String(transactionId));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function ensureSessionUploadDir(userId, transactionId) {
  const dir = path.join(sessionUploadRoot, String(userId), String(transactionId));
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function storeAttachment({ transactionId, fileName, mimeType, contentBase64 }) {
  const normalizedName = sanitizeFileName(fileName);
  const resolvedMimeType = allowedMimeTypes.has(mimeType)
    ? mimeType
    : extensionMimeTypes[path.extname(normalizedName).toLowerCase()];

  if (!resolvedMimeType || !allowedMimeTypes.has(resolvedMimeType)) {
    throw new Error('Unsupported file type. Upload a PDF, DOCX, or image document.');
  }

  const buffer = Buffer.from(String(contentBase64 || ''), 'base64');
  if (!buffer.length) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > 8 * 1024 * 1024) {
    throw new Error('Uploaded file exceeds the 8MB limit.');
  }

  const dir = ensureUploadDir(transactionId);
  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${normalizedName}`;
  const target = path.join(dir, storedName);
  fs.writeFileSync(target, buffer);

  return {
    originalName: normalizedName,
    storedName,
    mimeType: resolvedMimeType,
    size: buffer.length,
  };
}

function storeSessionAttachment({ userId, transactionId, fileName, mimeType, contentBase64 }) {
  const normalizedName = sanitizeFileName(fileName);
  const resolvedMimeType = allowedMimeTypes.has(mimeType)
    ? mimeType
    : extensionMimeTypes[path.extname(normalizedName).toLowerCase()];

  if (!resolvedMimeType || !allowedMimeTypes.has(resolvedMimeType)) {
    throw new Error('Unsupported file type. Upload a PDF, DOCX, or image document.');
  }

  const buffer = Buffer.from(String(contentBase64 || ''), 'base64');
  if (!buffer.length) {
    throw new Error('Uploaded file is empty.');
  }
  if (buffer.length > 8 * 1024 * 1024) {
    throw new Error('Uploaded file exceeds the 8MB limit.');
  }

  const dir = ensureSessionUploadDir(userId, transactionId);
  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${normalizedName}`;
  const target = path.join(dir, storedName);
  fs.writeFileSync(target, buffer);

  return {
    originalName: normalizedName,
    storedName,
    mimeType: resolvedMimeType,
    size: buffer.length,
    filePath: target,
    buffer,
  };
}

module.exports = {
  sessionUploadRoot,
  uploadRoot,
  storeAttachment,
  storeSessionAttachment,
};
