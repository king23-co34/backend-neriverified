const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo, optionalAuth } = require('../middleware/auth');
const {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty
} = require('../controllers/propertyController');

const router = express.Router();

const propertyValidation = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('area').trim().notEmpty().withMessage('Area is required'),
  body('type').trim().notEmpty().withMessage('Type is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('pricePerNight').isFloat({ min: 0 }).withMessage('pricePerNight must be a positive number'),
  body('amenities').optional().isArray(),
  body('images').optional().isArray()
];

router.get('/', optionalAuth, getProperties);
router.get('/:idOrSlug', optionalAuth, getProperty);

router.post('/', protect, restrictTo('admin'), propertyValidation, validate, createProperty);
router.patch('/:id', protect, restrictTo('admin'), updateProperty);
router.delete('/:id', protect, restrictTo('admin'), deleteProperty);

module.exports = router;
