const express = require('express');
const { authRequired } = require('../middleware/auth');
const { getCountryDetail } = require('../controllers/countryController');

const router = express.Router();

router.get('/:code', authRequired, getCountryDetail);

module.exports = router;

