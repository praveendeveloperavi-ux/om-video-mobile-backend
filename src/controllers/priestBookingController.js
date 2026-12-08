const { PriestBooking } = require('../models/PriestBooking');
const { AppError } = require('../middleware/errorMiddleware');

const toClient = (doc) => ({
  id: String(doc._id),
  priestId: doc.priestId,
  priestName: doc.priestName,
  poojaId: doc.poojaId,
  poojaName: doc.poojaName,
  duration: doc.duration,
  price: doc.price,
  bookingDate: doc.bookingDate,
  timeSlot: doc.timeSlot,
  mode: doc.mode,
  devoteeName: doc.devoteeName,
  phone: doc.phone,
  gotra: doc.gotra,
  address: doc.address,
  notes: doc.notes,
  status: doc.status,
  createdAt: doc.createdAt,
});

const getMyBookings = async (req, res, next) => {
  try {
    const docs = await PriestBooking.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    return res.status(200).json({ success: true, bookings: docs.map(toClient) });
  } catch (error) {
    return next(error);
  }
};

const ALLOWED_MODES = new Set(['at_home', 'at_temple', 'other', 'in_person', 'online']);

const createBooking = async (req, res, next) => {
  try {
    const {
      priestId,
      priestName,
      poojaId,
      poojaName,
      duration = '',
      price,
      bookingDate,
      timeSlot,
      mode = 'in_person',
      devoteeName,
      phone = '',
      gotra = '',
      address = '',
      notes = '',
    } = req.body || {};

    if (!priestId || !priestName || !poojaId || !poojaName || !bookingDate || !timeSlot || !devoteeName) {
      return next(new AppError('Please fill all required booking details', 400, 'VALIDATION_ERROR'));
    }

    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return next(new AppError('Invalid pooja price', 400, 'VALIDATION_ERROR'));
    }

    const booking = await PriestBooking.create({
      user: req.user._id,
      priestId: String(priestId).trim(),
      priestName: String(priestName).trim(),
      poojaId: String(poojaId).trim(),
      poojaName: String(poojaName).trim(),
      duration: String(duration).trim(),
      price: numericPrice,
      bookingDate: String(bookingDate).trim(),
      timeSlot: String(timeSlot).trim(),
      mode: ALLOWED_MODES.has(mode) ? mode : 'at_home',
      devoteeName: String(devoteeName).trim(),
      phone: String(phone || req.user.phone || '').trim(),
      gotra: String(gotra).trim(),
      address: String(address).trim(),
      notes: String(notes).trim(),
      status: 'pending',
    });

    return res.status(201).json({ success: true, booking: toClient(booking) });
  } catch (error) {
    return next(error);
  }
};

const confirmBooking = async (req, res, next) => {
  try {
    const booking = await PriestBooking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) {
      return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
    }
    booking.status = 'confirmed';
    await booking.save();
    return res.status(200).json({ success: true, booking: toClient(booking) });
  } catch (error) {
    return next(error);
  }
};

const cancelBooking = async (req, res, next) => {
  try {
    const booking = await PriestBooking.findOne({ _id: req.params.id, user: req.user._id });
    if (!booking) {
      return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
    }
    booking.status = 'cancelled';
    await booking.save();
    return res.status(200).json({ success: true, booking: toClient(booking) });
  } catch (error) {
    return next(error);
  }
};

module.exports = { getMyBookings, createBooking, confirmBooking, cancelBooking };
