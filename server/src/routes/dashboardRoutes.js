const express = require('express');
const { authRequired } = require('../middleware/auth');
const { getOverview } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/overview', authRequired, getOverview);

module.exports = router;

