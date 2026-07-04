const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property'
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[0-9+()\-\s]{7,20}$/, 'Please provide a valid phone number']
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    },
    checkIn: {
      type: Date
    },
    checkOut: {
      type: Date
    },
    guests: {
      type: Number,
      min: 1
    },
    message: {
      type: String,
      trim: true,
      maxlength: 2000
    },
    source: {
      type: String,
      enum: ['website_form', 'chatbot', 'admin', 'phone', 'whatsapp'],
      default: 'website_form'
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed'],
      default: 'pending'
    },
    adminNotes: {
      type: String,
      trim: true
    }
  },
  { timestamps: true }
);

bookingSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
