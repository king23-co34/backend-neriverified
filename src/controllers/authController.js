const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const { ApiError, success } = require('../utils/apiResponse');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshCookieOptions
} = require('../utils/tokens');

async function issueTokens(res, user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });
  res.cookie('refreshToken', refreshToken, refreshCookieOptions());
  return accessToken;
}

// @route POST /api/auth/register
// @desc  Register a new guest/user account
// @access Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw new ApiError(409, 'An account with this email already exists.');

  const user = await User.create({ name, email, password, phone, role: 'user' });
  const accessToken = await issueTokens(res, user);

  success(res, 201, { user: user.toSafeObject(), accessToken });
});

// @route POST /api/auth/login
// @desc  Login with email & password
// @access Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'This account has been deactivated. Contact support.');
  }

  const accessToken = await issueTokens(res, user);
  success(res, 200, { user: user.toSafeObject(), accessToken });
});

// @route POST /api/auth/refresh
// @desc  Exchange a valid refresh token cookie for a new access token
// @access Public (requires refreshToken cookie)
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies && req.cookies.refreshToken;
  if (!token) throw new ApiError(401, 'No refresh token provided.');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch (err) {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const user = await User.findById(decoded.id).select('+refreshTokenHash');
  if (!user || !user.refreshTokenHash || user.refreshTokenHash !== hashToken(token)) {
    throw new ApiError(401, 'Refresh token no longer valid. Please log in again.');
  }

  const accessToken = await issueTokens(res, user);
  success(res, 200, { user: user.toSafeObject(), accessToken });
});

// @route POST /api/auth/logout
// @desc  Clear refresh token cookie and invalidate it server-side
// @access Public
const logout = asyncHandler(async (req, res) => {
  const token = req.cookies && req.cookies.refreshToken;
  if (token) {
    try {
      const decoded = verifyRefreshToken(token);
      await User.findByIdAndUpdate(decoded.id, { $unset: { refreshTokenHash: 1 } });
    } catch (err) {
      // token already invalid/expired — nothing to clean up
    }
  }
  res.clearCookie('refreshToken', { path: '/api/auth' });
  success(res, 200, { message: 'Logged out successfully.' });
});

// @route GET /api/auth/me
// @desc  Get the currently authenticated user's profile
// @access Private
const getMe = asyncHandler(async (req, res) => {
  success(res, 200, { user: req.user.toSafeObject() });
});

// @route PATCH /api/auth/me
// @desc  Update own profile (name, phone)
// @access Private
const updateMe = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  await req.user.save();
  success(res, 200, { user: req.user.toSafeObject() });
});

// @route PATCH /api/auth/password
// @desc  Change own password
// @access Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!(await user.comparePassword(currentPassword))) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  const accessToken = await issueTokens(res, user);
  success(res, 200, { message: 'Password updated successfully.', accessToken });
});

module.exports = { register, login, refresh, logout, getMe, updateMe, changePassword };
