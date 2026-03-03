const express = require('express');
const { authRequired, requireRoles } = require('../middleware/auth');
const {
  getById,
  createTransaction,
  rescoreTransaction,
} = require('../controllers/transactionController');

const router = express.Router();

router.get('/:id', authRequired, getById);

// Upload/create a transaction (typically Admin/Investigator)
router.post('/', authRequired, requireRoles(['Admin', 'Investigator']), createTransaction);

// Risk scoring endpoint (re-score using current heuristics)
router.post(
  '/:id/rescore',
  authRequired,
  requireRoles(['Admin', 'Investigator', 'ComplianceOfficer']),
  rescoreTransaction
);

module.exports = router;

