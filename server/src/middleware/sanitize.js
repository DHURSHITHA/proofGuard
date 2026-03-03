// Minimal request sanitization:
// - strips Mongo operator keys like $where
// - strips keys containing dots
// Helps mitigate operator injection without adding heavy dependencies.

function isPlainObject(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    (value.constructor === Object || Object.getPrototypeOf(value) === null)
  );
}

function sanitizeObject(obj) {
  if (!isPlainObject(obj)) return obj;
  const clean = {};

  Object.keys(obj).forEach((key) => {
    if (key.startsWith('$')) return;
    if (key.includes('.')) return;

    const value = obj[key];
    if (Array.isArray(value)) {
      clean[key] = value.map((v) => (isPlainObject(v) ? sanitizeObject(v) : v));
    } else if (isPlainObject(value)) {
      clean[key] = sanitizeObject(value);
    } else {
      clean[key] = value;
    }
  });

  return clean;
}

function sanitizeRequest(req, res, next) {
  if (req.body && isPlainObject(req.body)) {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && isPlainObject(req.query)) {
    req.query = sanitizeObject(req.query);
  }
  next();
}

module.exports = { sanitizeRequest };

