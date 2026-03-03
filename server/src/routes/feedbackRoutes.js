const express = require('express');
const { authRequired, requireRoles } = require('../middleware/auth');
const { createFeedback, listFeedback } = require('../controllers/feedbackController');

const router = express.Router();

router.get('/', authRequired, requireRoles(['Admin', 'Investigator', 'ComplianceOfficer']), listFeedback);
router.post('/', authRequired, requireRoles(['Admin', 'Investigator']), createFeedback);

module.exports = router;

