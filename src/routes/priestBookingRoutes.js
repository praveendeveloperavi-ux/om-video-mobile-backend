const express = require('express');
const { getMyBookings, createBooking, confirmBooking, cancelBooking } = require('../controllers/priestBookingController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getMyBookings);
router.post('/', protect, createBooking);
router.patch('/:id/confirm', protect, confirmBooking);
router.patch('/:id/cancel', protect, cancelBooking);

module.exports = router;
