const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { chatLimiter } = require('../middleware/rateLimiters');
const { sendMessage } = require('../controllers/chatController');

const router = express.Router();

router.post(
  '/',
  chatLimiter,
  [body('message').trim().notEmpty().withMessage('message is required')],
  validate,
  sendMessage
);

module.exports = router;
