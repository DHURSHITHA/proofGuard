const { AuditLog } = require('../models/AuditLog');
const { verifyTokenSilently } = require('../utils/jwtUtils');

async function auditLogger(req, res, next) {
  const start = Date.now();

  res.on('finish', async () => {
    try {
      const durationMs = Date.now() - start;
      const authHeader = req.headers.authorization;
      const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.replace('Bearer ', '')
        : null;

      const decoded = token ? verifyTokenSilently(token) : null;

      await AuditLog.create({
        user: decoded ? decoded.sub : undefined,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        action: `${req.method} ${req.originalUrl}`,
        meta: {
          durationMs,
        },
      });
    } catch (err) {
      // Do not break request flow if audit logging fails
      if (process.env.NODE_ENV !== 'test') {
        // eslint-disable-next-line no-console
        console.error('Audit log error', err.message);
      }
    }
  });

  next();
}

module.exports = { auditLogger };

