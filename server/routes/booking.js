const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const bookingController = require('../controllers/bookingController');

/**
 * Booking Routes
 * All routes require authentication
 */

// Lock seats temporarily (step 1 of booking)
router.post('/lock', auth.protect, bookingController.lockSeats);

// Release seat locks (cancel selection)
router.post('/release', auth.protect, bookingController.releaseSeats);

// Extend seat lock (called periodically from frontend)
router.post('/extend-lock', auth.protect, bookingController.extendLock);

// Verify locks before payment (called before redirecting to payment)
router.post('/verify-locks', auth.protect, bookingController.verifyLocks);

// Check booking status for polling (used by client after Stripe redirect)
router.get('/status/:sessionId', bookingController.getBookingStatus);

// Get available seats for a showtime
router.get('/showtime/:showtimeId/seats', bookingController.getAvailableSeats);

// Get specific booking details
router.get('/:bookingId', auth.protect, bookingController.getBooking);

// Get all user bookings
router.get('/user/all', auth.protect, bookingController.getUserBookings);

// Cancel booking
router.post('/:bookingId/cancel', auth.protect, bookingController.cancelBooking);

module.exports = router;
