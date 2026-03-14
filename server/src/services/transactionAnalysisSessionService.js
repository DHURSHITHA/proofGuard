const fs = require('fs');

const sessionStore = new Map();

function sessionKey(userId, transactionId) {
  return `${String(userId)}:${String(transactionId)}`;
}

function getTransactionSession(userId, transactionId) {
  return sessionStore.get(sessionKey(userId, transactionId)) || null;
}

function setTransactionSession(userId, transactionId, payload) {
  sessionStore.set(sessionKey(userId, transactionId), payload);
  return payload;
}

function deleteFile(filePath) {
  if (!filePath) return;
  try {
    fs.unlinkSync(filePath);
  } catch (err) {
    if (err.code !== 'ENOENT') {
      throw err;
    }
  }
}

function clearTransactionSession(userId, transactionId) {
  const key = sessionKey(userId, transactionId);
  const entry = sessionStore.get(key);
  if (entry?.tempFilePath) {
    deleteFile(entry.tempFilePath);
  }
  sessionStore.delete(key);
}

function clearUserSessions(userId) {
  const prefix = `${String(userId)}:`;
  [...sessionStore.keys()].forEach((key) => {
    if (!key.startsWith(prefix)) return;
    const entry = sessionStore.get(key);
    if (entry?.tempFilePath) {
      deleteFile(entry.tempFilePath);
    }
    sessionStore.delete(key);
  });
}

module.exports = {
  getTransactionSession,
  setTransactionSession,
  clearTransactionSession,
  clearUserSessions,
};
