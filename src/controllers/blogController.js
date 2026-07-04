const asyncHandler = require('express-async-handler');
const BlogPost = require('../models/BlogPost');
const { ApiError, success } = require('../utils/apiResponse');

// @route GET /api/blog
// @desc  List blog posts (public sees only published)
// @access Public
const getPosts = asyncHandler(async (req, res) => {
  const { category, search, page = 1, limit = 10 } = req.query;
  const filter = {};

  if (!req.user || req.user.role !== 'admin') {
    filter.isPublished = true;
  } else if (req.query.isPublished !== undefined) {
    filter.isPublished = req.query.isPublished === 'true';
  }

  if (category) filter.category = new RegExp(category, 'i');
  if (search) filter.$text = { $search: search };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    BlogPost.find(filter)
      .populate('author', 'name')
      .sort('-publishedAt -createdAt')
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .select('-content'),
    BlogPost.countDocuments(filter)
  ]);

  success(res, 200, items, { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
});

// @route GET /api/blog/:idOrSlug
// @desc  Get a single blog post (full content) by id or slug
// @access Public
const getPost = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? { _id: idOrSlug } : { slug: idOrSlug };

  const post = await BlogPost.findOne(query).populate('author', 'name');
  if (!post) throw new ApiError(404, 'Blog post not found.');

  if (!post.isPublished && (!req.user || req.user.role !== 'admin')) {
    throw new ApiError(404, 'Blog post not found.');
  }

  success(res, 200, post);
});

// @route POST /api/blog
// @desc  Create a blog post
// @access Private/Admin
const createPost = asyncHandler(async (req, res) => {
  const post = await BlogPost.create({ ...req.body, author: req.user._id });
  success(res, 201, post);
});

// @route PATCH /api/blog/:id
// @desc  Update a blog post
// @access Private/Admin
const updatePost = asyncHandler(async (req, res) => {
  const post = await BlogPost.findById(req.params.id);
  if (!post) throw new ApiError(404, 'Blog post not found.');

  Object.assign(post, req.body);
  await post.save();

  success(res, 200, post);
});

// @route DELETE /api/blog/:id
// @desc  Delete a blog post
// @access Private/Admin
const deletePost = asyncHandler(async (req, res) => {
  const post = await BlogPost.findByIdAndDelete(req.params.id);
  if (!post) throw new ApiError(404, 'Blog post not found.');
  success(res, 200, { message: 'Blog post deleted successfully.' });
});

module.exports = { getPosts, getPost, createPost, updatePost, deletePost };
