const mongoose = require('mongoose');

const priestBookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    priestId: { type: String, required: true, trim: true },
    priestName: { type: String, required: true, trim: true },
    poojaId: { type: String, required: true, trim: true },
    poojaName: { type: String, required: true, trim: true },
    duration: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    bookingDate: { type: String, required: true, trim: true },
    timeSlot: { type: String, required: true, trim: true },
    mode: {
      type: String,
      enum: ['at_home', 'at_temple', 'other', 'in_person', 'online'],
      default: 'at_home',
    },
    devoteeName: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, default: '', trim: true, maxlength: 30 },
    gotra: { type: String, default: '', trim: true, maxlength: 80 },
    address: { type: String, default: '', trim: true, maxlength: 300 },
    notes: { type: String, default: '', trim: true, maxlength: 300 },
    status: { type: String, enum: ['pending', 'confirmed', 'cancelled'], default: 'pending' },
  },
  { timestamps: true }
);

const PriestBooking = mongoose.model('PriestBooking', priestBookingSchema);

module.exports = { PriestBooking };
