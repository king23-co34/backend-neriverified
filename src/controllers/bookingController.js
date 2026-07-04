const asyncHandler = require('express-async-handler');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const { ApiError, success } = require('../utils/apiResponse');
const { sendBookingNotification } = require('../services/emailService');

// @route POST /api/bookings
// @desc  Create a new booking / enquiry (matches the site's "Check Availability" form)
// @access Public
const createBooking = asyncHandler(async (req, res) => {
  const { property, name, phone, email, checkin, checkout, guests, message, source } = req.body;

  if (property) {
    const exists = await Property.findById(property);
    if (!exists) throw new ApiError(404, 'Selected property could not be found.');
  }

  const booking = await Booking.create({
    property: property || undefined,
    user: req.user ? req.user._id : undefined,
    name,
    phone,
    email,
    checkIn: checkin || undefined,
    checkOut: checkout || undefined,
    guests,
    message,
    source: source || 'website_form'
  });

  sendBookingNotification(booking).catch(() => {});

  success(res, 201, {
    booking,
    message: `Thank you, ${name.split(' ')[0]}. Our team will contact you shortly on ${phone}.`
  });
});

// @route GET /api/bookings
// @desc  List all bookings with optional filters (status, date range)
// @access Private/Admin
const getBookings = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(100, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('property', 'name area slug')
      .sort('-createdAt')
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Booking.countDocuments(filter)
  ]);

  success(res, 200, items, { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) });
});

// @route GET /api/bookings/me
// @desc  Get bookings made by the logged-in user
// @access Private
const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ user: req.user._id }).populate('property', 'name area slug').sort('-createdAt');
  success(res, 200, bookings);
});

// @route GET /api/bookings/:id
// @desc  Get a single booking
// @access Private/Admin
const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate('property', 'name area slug');
  if (!booking) throw new ApiError(404, 'Booking not found.');
  success(res, 200, booking);
});

// @route PATCH /api/bookings/:id
// @desc  Update booking status / admin notes
// @access Private/Admin
const updateBooking = asyncHandler(async (req, res) => {
  const { status, adminNotes, checkIn, checkOut, guests } = req.body;
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');

  if (status !== undefined) booking.status = status;
  if (adminNotes !== undefined) booking.adminNotes = adminNotes;
  if (checkIn !== undefined) booking.checkIn = checkIn;
  if (checkOut !== undefined) booking.checkOut = checkOut;
  if (guests !== undefined) booking.guests = guests;

  await booking.save();
  success(res, 200, booking);
});

// @route DELETE /api/bookings/:id
// @desc  Delete a booking
// @access Private/Admin
const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndDelete(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  success(res, 200, { message: 'Booking deleted successfully.' });
});

module.exports = { createBooking, getBookings, getMyBookings, getBooking, updateBooking, deleteBooking };
