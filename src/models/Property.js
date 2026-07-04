const mongoose = require('mongoose');
const slugify = require('slugify');

const propertySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Property name is required'],
      trim: true,
      maxlength: 150
    },
    slug: {
      type: String,
      unique: true,
      index: true
    },
    area: {
      type: String,
      required: [true, 'Area / neighbourhood is required'],
      trim: true
    },
    address: {
      type: String,
      trim: true
    },
    type: {
      type: String,
      required: [true, 'Property type is required'],
      trim: true // e.g. "2-Bedroom, Fully Furnished", "Studio"
    },
    bedrooms: {
      type: Number,
      default: 1,
      min: 0
    },
    bathrooms: {
      type: Number,
      default: 1,
      min: 0
    },
    maxGuests: {
      type: Number,
      default: 2,
      min: 1
    },
    description: {
      type: String,
      required: [true, 'Description is required']
    },
    pricePerNight: {
      type: Number,
      required: [true, 'Price per night is required'],
      min: 0
    },
    pricePerWeek: {
      type: Number,
      min: 0
    },
    pricePerMonth: {
      type: Number,
      min: 0
    },
    currency: {
      type: String,
      default: 'NGN'
    },
    amenities: {
      type: [String],
      default: []
    },
    images: {
      type: [String],
      default: []
    },
    coverImage: {
      type: String
    },
    isFeatured: {
      type: Boolean,
      default: false
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
    isVerified: {
      type: Boolean,
      default: true
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'archived'],
      default: 'published'
    },
    location: {
      lat: Number,
      lng: Number
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  },
  { timestamps: true }
);

propertySchema.index({ area: 1, isAvailable: 1, status: 1 });
propertySchema.index({ name: 'text', description: 'text', area: 'text' });

propertySchema.pre('validate', function generateSlug(next) {
  if (this.name && (!this.slug || this.isModified('name'))) {
    this.slug = slugify(`${this.name}-${Date.now().toString().slice(-5)}`, {
      lower: true,
      strict: true
    });
  }
  next();
});

module.exports = mongoose.model('Property', propertySchema);
