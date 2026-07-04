const asyncHandler = require('express-async-handler');
const Property = require('../models/Property');
const { ApiError, success } = require('../utils/apiResponse');

// @route GET /api/properties
// @desc  List properties with optional search/filter/pagination (public sees only published+available by default)
// @access Public
const getProperties = asyncHandler(async (req, res) => {
  const {
    area,
    minPrice,
    maxPrice,
    bedrooms,
    guests,
    featured,
    search,
    page = 1,
    limit = 12,
    sort = '-createdAt'
  } = req.query;

  const filter = {};

  // Public (non-admin) requests only ever see published + available listings
  if (!req.user || req.user.role !== 'admin') {
    filter.status = 'published';
  } else if (req.query.status) {
    filter.status = req.query.status;
  }

  if (area) filter.area = new RegExp(area, 'i');
  if (bedrooms) filter.bedrooms = { $gte: Number(bedrooms) };
  if (guests) filter.maxGuests = { $gte: Number(guests) };
  if (featured !== undefined) filter.isFeatured = featured === 'true';
  if (minPrice || maxPrice) {
    filter.pricePerNight = {};
    if (minPrice) filter.pricePerNight.$gte = Number(minPrice);
    if (maxPrice) filter.pricePerNight.$lte = Number(maxPrice);
  }
  if (search) filter.$text = { $search: search };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  const [items, total] = await Promise.all([
    Property.find(filter)
      .sort(sort)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Property.countDocuments(filter)
  ]);

  success(res, 200, items, {
    page: pageNum,
    limit: limitNum,
    total,
    totalPages: Math.ceil(total / limitNum)
  });
});

// @route GET /api/properties/:idOrSlug
// @desc  Get a single property by id or slug
// @access Public
const getProperty = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? { _id: idOrSlug } : { slug: idOrSlug };

  const property = await Property.findOne(query);
  if (!property) throw new ApiError(404, 'Property not found.');

  if (property.status !== 'published' && (!req.user || req.user.role !== 'admin')) {
    throw new ApiError(404, 'Property not found.');
  }

  success(res, 200, property);
});

// @route POST /api/properties
// @desc  Create a new property listing
// @access Private/Admin
const createProperty = asyncHandler(async (req, res) => {
  const property = await Property.create({ ...req.body, createdBy: req.user._id });
  success(res, 201, property);
});

// @route PATCH /api/properties/:id
// @desc  Update a property listing
// @access Private/Admin
const updateProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) throw new ApiError(404, 'Property not found.');

  Object.assign(property, req.body);
  await property.save();

  success(res, 200, property);
});

// @route DELETE /api/properties/:id
// @desc  Delete a property listing
// @access Private/Admin
const deleteProperty = asyncHandler(async (req, res) => {
  const property = await Property.findByIdAndDelete(req.params.id);
  if (!property) throw new ApiError(404, 'Property not found.');
  success(res, 200, { message: 'Property deleted successfully.' });
});

module.exports = { getProperties, getProperty, createProperty, updateProperty, deleteProperty };
