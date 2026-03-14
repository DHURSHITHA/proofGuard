const express = require('express');
const { authRequired } = require('../middleware/auth');
const { getOverview, triggerLatestAlert } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/overview', authRequired, getOverview);
router.post('/latest-alert', authRequired, triggerLatestAlert);

module.exports = router;

