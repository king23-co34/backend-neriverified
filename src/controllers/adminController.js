const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const BlogPost = require('../models/BlogPost');
const { ApiError, success } = require('../utils/apiResponse');

// @route GET /api/admin/dashboard
// @desc  High-level stats for the admin dashboard
// @access Private/Admin
const getDashboardStats = asyncHandler(async (req, res) => {
  const [
    totalProperties,
    publishedProperties,
    totalBookings,
    pendingBookings,
    confirmedBookings,
    totalBlogPosts,
    publishedBlogPosts,
    totalUsers,
    recentBookings
  ] = await Promise.all([
    Property.countDocuments(),
    Property.countDocuments({ status: 'published' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'confirmed' }),
    BlogPost.countDocuments(),
    BlogPost.countDocuments({ isPublished: true }),
    User.countDocuments(),
    Booking.find().sort('-createdAt').limit(5).populate('property', 'name area')
  ]);

  success(res, 200, {
    properties: { total: totalProperties, published: publishedProperties },
    bookings: { total: totalBookings, pending: pendingBookings, confirmed: confirmedBookings },
    blog: { total: totalBlogPosts, published: publishedBlogPosts },
    users: { total: totalUsers },
    recentBookings
  });
});

// @route GET /api/admin/users
// @desc  List all users
// @access Private/Admin
const getUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, role } = req.query;
  const filter = {};
  if (role) filter.role = role;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort('-createdAt')
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter)
  ]);

  success(
    res,
    200,
    items.map((u) => u.toSafeObject()),
    { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) }
  );
});

// @route PATCH /api/admin/users/:id
// @desc  Update a user's role or active status
// @access Private/Admin
const updateUser = asyncHandler(async (req, res) => {
  const { role, isActive } = req.body;

  if (req.params.id === String(req.user._id) && role && role !== 'admin') {
    throw new ApiError(400, 'You cannot demote your own admin account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');

  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  await user.save();

  success(res, 200, user.toSafeObject());
});

// @route DELETE /api/admin/users/:id
// @desc  Delete a user account
// @access Private/Admin
const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) {
    throw new ApiError(400, 'You cannot delete your own account while logged in.');
  }
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  success(res, 200, { message: 'User deleted successfully.' });
});

module.exports = { getDashboardStats, getUsers, updateUser, deleteUser };
