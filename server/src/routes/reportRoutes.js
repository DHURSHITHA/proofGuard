const express = require('express');
const { authRequired, requireRoles } = require('../middleware/auth');
const { listReports, createReport } = require('../controllers/reportController');

const router = express.Router();

router.get('/', authRequired, requireRoles(['Admin', 'ComplianceOfficer', 'Investigator']), listReports);
router.post('/', authRequired, requireRoles(['Admin', 'ComplianceOfficer']), createReport);

module.exports = router;

