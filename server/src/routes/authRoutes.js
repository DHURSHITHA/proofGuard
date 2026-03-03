const express = require('express');
const { login, getProfile, switchMode } = require('../controllers/authController');
const { authRequired } = require('../middleware/auth');

const router = express.Router();

router.post('/login', login);
router.get('/me', authRequired, getProfile);
router.post('/mode', authRequired, switchMode);

module.exports = router;

