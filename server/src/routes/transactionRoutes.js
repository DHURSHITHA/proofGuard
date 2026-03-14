const express = require('express');
const { authRequired, requireRoles } = require('../middleware/auth');
const {
  getById,
  createTransaction,
  rescoreTransaction,
  uploadAttachment,
  getAIInsights,
} = require('../controllers/transactionController');

const router = express.Router();

router.get('/:id', authRequired, getById);
router.get('/:id/ai-insights', authRequired, getAIInsights);

// Upload/create a transaction (typically Admin/Investigator)
router.post('/', authRequired, requireRoles(['Admin', 'Investigator']), createTransaction);

// Risk scoring endpoint (re-score using current heuristics)
router.post(
  '/:id/rescore',
  authRequired,
  requireRoles(['Admin', 'Investigator', 'ComplianceOfficer']),
  rescoreTransaction
);

router.post(
  '/:id/attachments',
  authRequired,
  requireRoles(['Admin', 'Investigator', 'ComplianceOfficer']),
  uploadAttachment
);

module.exports = router;

