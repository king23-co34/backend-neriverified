const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo, optionalAuth } = require('../middleware/auth');
const { bookingLimiter } = require('../middleware/rateLimiters');
const {
  createBooking,
  getBookings,
  getMyBookings,
  getBooking,
  updateBooking,
  deleteBooking
} = require('../controllers/bookingController');

const router = express.Router();

router.post(
  '/',
  bookingLimiter,
  optionalAuth,
  [
    body('name').trim().notEmpty().withMessage('Full name is required'),
    body('phone')
      .trim()
      .matches(/^[0-9+()\-\s]{7,20}$/)
      .withMessage('A valid phone number is required'),
    body('email').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email'),
    body('checkin').optional({ checkFalsy: true }).isISO8601().withMessage('checkin must be a valid date'),
    body('checkout').optional({ checkFalsy: true }).isISO8601().withMessage('checkout must be a valid date'),
    body('guests').optional({ checkFalsy: true }).isInt({ min: 1 }),
    body('message').optional().trim().isLength({ max: 2000 })
  ],
  validate,
  createBooking
);

router.get('/me', protect, getMyBookings);
router.get('/', protect, restrictTo('admin'), getBookings);
router.get('/:id', protect, restrictTo('admin'), getBooking);
router.patch('/:id', protect, restrictTo('admin'), updateBooking);
router.delete('/:id', protect, restrictTo('admin'), deleteBooking);

module.exports = router;
