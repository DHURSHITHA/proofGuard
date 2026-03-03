const express = require('express');
const { authRequired } = require('../middleware/auth');
const { chat } = require('../controllers/chatController');

const router = express.Router();

router.post('/', authRequired, chat);

module.exports = router;

