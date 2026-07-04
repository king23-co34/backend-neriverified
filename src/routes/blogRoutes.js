const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, restrictTo, optionalAuth } = require('../middleware/auth');
const { getPosts, getPost, createPost, updatePost, deletePost } = require('../controllers/blogController');

const router = express.Router();

const postValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('excerpt').trim().notEmpty().withMessage('Excerpt is required'),
  body('content').trim().notEmpty().withMessage('Content is required')
];

router.get('/', optionalAuth, getPosts);
router.get('/:idOrSlug', optionalAuth, getPost);

router.post('/', protect, restrictTo('admin'), postValidation, validate, createPost);
router.patch('/:id', protect, restrictTo('admin'), updatePost);
router.delete('/:id', protect, restrictTo('admin'), deletePost);

module.exports = router;
