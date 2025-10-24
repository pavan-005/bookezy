const Booking = require('../models/Booking');
const Showtime = require('../models/Showtime');
const Screen = require('../models/Screen');
const SeatLockService = require('../services/seatLockService');
const stripeService = require('../services/stripeService');
const { addBookingJob } = require('../workers/bookingWorker');
const stripe = require('stripe')(process.env.STRIPE_SECRET);
const { redisClient } = require('../config/redis');

/**
 * Booking Controller
 * Handles seat locking, releasing, and booking confirmation
 */

/**
 * Lock seats temporarily (step 1 of booking process)
 * POST /api/booking/lock
 */
exports.lockSeats = async (req, res) => {
    try {
        const { showtimeId, seats } = req.body;
        const userId = req.user.id; // From auth middleware

        if (!showtimeId || !seats || !Array.isArray(seats) || seats.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Showtime ID and seats array are required'
            });
        }
            // Restrict max seats per booking
            if (seats.length > 10) {
                return res.status(400).json({
                    success: false,
                    message: 'You can only book a maximum of 10 seats per booking.'
                });
            }

        // Verify showtime exists
        const showtime = await Showtime.findById(showtimeId).populate('screen');
        if (!showtime) {
            return res.status(404).json({
                success: false,
                message: 'Showtime not found'
            });
        }

        // Convert seat identifiers to standardized format (e.g., "A1")
        const seatIdentifiers = seats.map(seat => {
            if (typeof seat === 'string') return seat;
            if (seat.row && seat.number) return `${seat.row}${seat.number}`;
            throw new Error('Invalid seat format');
        });

        // Check if seats exist in screen's seating plan
        const screen = showtime.screen;
        const invalidSeats = seatIdentifiers.filter(seatId => {
            const match = seatId.match(/([A-Za-z]+)(\d+)/);
            if (!match) return true;
            
            const [, row, number] = match;
            const maxRow = screen.seatPlan?.row;
            const maxCol = screen.seatPlan?.column;

            if (!maxRow || !maxCol) return true;

            // Check row validity
            if (maxRow.length !== row.length) {
                return maxRow.length < row.length;
            }
            if (maxRow.localeCompare(row) < 0) return true;

            // Check column validity
            if (parseInt(number) > maxCol) return true;

            return false;
        });

        if (invalidSeats.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'One or more seats are invalid',
                invalidSeats
            });
        }

        // Check if seats are already permanently booked in MongoDB
        const bookedSeats = showtime.seats.filter(seat => 
            seatIdentifiers.some(seatId => {
                const match = seatId.match(/([A-Za-z]+)(\d+)/);
                if (!match) return false;
                const [, row, number] = match;
                return seat.row === row && seat.number === parseInt(number, 10);
            })
        );

        if (bookedSeats.length > 0) {
            const alreadyBooked = bookedSeats.map(seat => `${seat.row}${seat.number}`);
            return res.status(409).json({
                success: false,
                message: 'One or more seats are already booked',
                bookedSeats: alreadyBooked
            });
        }

        // Try to lock seats in Redis
        const lockResult = await SeatLockService.lockSeats(
            showtimeId,
            seatIdentifiers,
            userId
        );

        if (!lockResult.success) {
            return res.status(409).json({
                success: false,
                message: 'One or more seats are currently locked by another user',
                failedSeats: lockResult.failedSeats
            });
        }

        // Schedule a job to auto-release if not confirmed
        await addBookingJob('release-expired-lock', {
            showtimeId,
            seats: seatIdentifiers,
            userId
        }, 5 * 60 * 1000); // 5 minutes delay

        res.status(200).json({
            success: true,
            message: 'Seats locked successfully',
            data: {
                showtimeId,
                seats: lockResult.lockedSeats,
                lockExpiry: lockResult.lockExpiry,
                expiresIn: 300 // seconds
            }
        });
    } catch (error) {
        console.error('Error locking seats:', error);
        res.status(500).json({
            success: false,
            message: 'Error locking seats',
            error: error.message
        });
    }
};

/**
 * Release seat locks (cancel selection)
 * POST /api/booking/release
 */
exports.releaseSeats = async (req, res) => {
    try {
        const { showtimeId, seats } = req.body;
        const userId = req.user.id;

        if (!showtimeId || !seats || !Array.isArray(seats)) {
            return res.status(400).json({
                success: false,
                message: 'Showtime ID and seats array are required'
            });
        }

        // Convert to seat identifiers
        const seatIdentifiers = seats.map(seat => {
            if (typeof seat === 'string') return seat;
            if (seat.row && seat.number) return `${seat.row}${seat.number}`;
            throw new Error('Invalid seat format');
        });

        // Release locks in Redis
        const releaseResult = await SeatLockService.releaseSeats(
            showtimeId,
            seatIdentifiers,
            userId
        );

        res.status(200).json({
            success: true,
            message: 'Seats released successfully',
            data: {
                releasedSeats: releaseResult.releasedSeats,
                failedSeats: releaseResult.failedSeats
            }
        });
    } catch (error) {
        console.error('Error releasing seats:', error);
        res.status(500).json({
            success: false,
            message: 'Error releasing seats',
            error: error.message
        });
    }
};

/**
 * Get booking details
 * GET /api/booking/:bookingId
 */
exports.getBooking = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const userId = req.user.id;

        const booking = await Booking.findOne({ bookingId })
            .populate({
                path: 'showId',
                populate: [
                    { path: 'movie' },
                    { path: 'screen' }
                ]
            });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Verify user owns this booking
        if (booking.userId.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized access to booking'
            });
        }

        res.status(200).json({
            success: true,
            data: booking
        });
    } catch (error) {
        console.error('Error fetching booking:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching booking',
            error: error.message
        });
    }
};

/**
 * Get user's bookings
 * GET /api/booking/user/all
 */
exports.getUserBookings = async (req, res) => {
    try {
        const userId = req.user.id;
        const { status, limit = 50, page = 1 } = req.query;

        const query = { userId };
        if (status) {
            query.status = status;
        }

        const bookings = await Booking.find(query)
            .populate({
                path: 'showId',
                populate: [
                    { path: 'movie' },
                    { path: 'screen' }
                ]
            })
            .sort({ createdAt: -1 })
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Booking.countDocuments(query);

        res.status(200).json({
            success: true,
            data: bookings,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Error fetching user bookings:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching bookings',
            error: error.message
        });
    }
};

/**
 * Cancel booking
 * POST /api/booking/:bookingId/cancel
 */
exports.cancelBooking = async (req, res) => {
    try {
        const { bookingId } = req.params;
        const userId = req.user.id;

        const booking = await Booking.findOne({ bookingId });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: 'Booking not found'
            });
        }

        // Verify user owns this booking
        if (booking.userId.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Unauthorized access to booking'
            });
        }

        // Check if booking can be cancelled
        if (booking.status === 'cancelled') {
            return res.status(400).json({
                success: false,
                message: 'Booking is already cancelled'
            });
        }

        if (booking.status === 'refunded') {
            return res.status(400).json({
                success: false,
                message: 'Booking has already been refunded'
            });
        }

        // Update booking status
        booking.status = 'cancelled';
        await booking.save();

        // Remove seats from showtime
        const showtime = await Showtime.findById(booking.showId);
        if (showtime) {
            showtime.seats = showtime.seats.filter(seat => {
                return !booking.seats.some(bookingSeat => 
                    seat.row === bookingSeat.row && 
                    seat.number === bookingSeat.number
                );
            });
            await showtime.save();
        }

        // Schedule refund processing job
        try {
            await addBookingJob('process-refund', {
                bookingId: booking.bookingId,
                userId,
                amount: booking.payment.amount
            });
            console.log('✅ Refund processing job scheduled for booking:', booking.bookingId);
        } catch (refundError) {
            console.error('❌ Failed to schedule refund processing:', refundError);
            // Don't fail the cancellation if refund job scheduling fails
        }

        res.status(200).json({
            success: true,
            message: 'Booking cancelled successfully',
            data: booking
        });
    } catch (error) {
        console.error('Error cancelling booking:', error);
        res.status(500).json({
            success: false,
            message: 'Error cancelling booking',
            error: error.message
        });
    }
};

/**
 * Verify seat locks before payment (called before redirecting to payment)
 * POST /api/booking/verify-locks
 */
exports.verifyLocks = async (req, res) => {
    try {
        const { showtimeId, seats } = req.body;
        const userId = req.user.id;

        // Verify locks request

        if (!showtimeId || !seats || !Array.isArray(seats)) {
            return res.status(400).json({
                success: false,
                message: 'Showtime ID and seats array are required'
            });
        }

        // Convert to seat identifiers
        const seatIdentifiers = seats.map(seat => {
            if (typeof seat === 'string') return seat;
            if (seat.row && seat.number) return `${seat.row}${seat.number}`;
            throw new Error('Invalid seat format');
        });

        // Verify showtime exists
        const showtime = await Showtime.findById(showtimeId);
        if (!showtime) {
            return res.status(404).json({
                success: false,
                message: 'Showtime not found'
            });
        }

        // Check if seats are locked by this user
        const lockCheck = await SeatLockService.checkSeats(showtimeId, seatIdentifiers);
        const userHasLock = seatIdentifiers.every(seatId => {
            const lockData = lockCheck.details[seatId];
            return lockData && lockData.userId === userId;
        });

        // Lock verification result

        if (!userHasLock) {
            return res.status(403).json({
                success: false,
                message: 'You do not have a valid lock on these seats. Please select seats again.',
                lockedSeats: lockCheck.locked,
                availableSeats: lockCheck.available
            });
        }

        // Double-check seats aren't already booked in MongoDB
        const bookedSeats = showtime.seats.filter(seat =>
            seatIdentifiers.some(seatId => {
                const match = seatId.match(/([A-Za-z]+)(\d+)/);
                if (!match) return false;
                const [, row, number] = match;
                return seat.row === row && seat.number === parseInt(number, 10);
            })
        );

        if (bookedSeats.length > 0) {
            // Release locks since seats are already booked
            await SeatLockService.releaseSeats(showtimeId, seatIdentifiers, userId);

            const alreadyBooked = bookedSeats.map(seat => `${seat.row}${seat.number}`);
            // Seats already booked

            return res.status(409).json({
                success: false,
                message: 'One or more seats were booked by another user',
                bookedSeats: alreadyBooked
            });
        }

        // Lock verification successful for seats

        res.status(200).json({
            success: true,
            message: 'Seats are locked and available for booking',
            data: {
                verifiedSeats: seatIdentifiers,
                lockExpiry: Date.now() + (5 * 60 * 1000) // 5 minutes from now
            }
        });
    } catch (error) {
        console.error('Error verifying locks:', error);
        res.status(500).json({
            success: false,
            message: 'Error verifying seat locks',
            error: error.message
        });
    }
};

/**
 * Extend seat lock (called periodically from frontend)
 * POST /api/booking/extend-lock
 */
exports.extendLock = async (req, res) => {
    try {
        const { showtimeId, seats } = req.body;
        const userId = req.user.id;

        // Extend lock request

        if (!showtimeId || !seats || !Array.isArray(seats)) {
            return res.status(400).json({
                success: false,
                message: 'Showtime ID and seats array are required'
            });
        }

        const seatIdentifiers = seats.map(seat => {
            if (typeof seat === 'string') return seat;
            if (seat.row && seat.number) return `${seat.row}${seat.number}`;
            throw new Error('Invalid seat format');
        });

        const extendResult = await SeatLockService.extendLock(
            showtimeId,
            seatIdentifiers,
            userId
        );

        // Extend lock result

        if (!extendResult.success) {
            return res.status(400).json({
                success: false,
                message: 'Failed to extend lock',
                failedSeats: extendResult.failedSeats
            });
        }

        res.status(200).json({
            success: true,
            message: 'Lock extended successfully',
            data: {
                extendedSeats: extendResult.extendedSeats,
                newExpiry: extendResult.newExpiry
            }
        });
    } catch (error) {
        console.error('Error extending lock:', error);
        res.status(500).json({
            success: false,
            message: 'Error extending lock',
            error: error.message
        });
    }
};;

/**
 * Get available seats for a showtime
 * GET /api/booking/showtime/:showtimeId/seats
 */
exports.getAvailableSeats = async (req, res) => {
    try {
        const { showtimeId } = req.params;

        const showtime = await Showtime.findById(showtimeId).populate('screen');
        if (!showtime) {
            return res.status(404).json({
                success: false,
                message: 'Showtime not found'
            });
        }

        const screen = showtime.screen;
        const maxRow = screen.seatPlan?.row || 'J';
        const maxCol = screen.seatPlan?.column || 10;

        // Get all seats in screen
        const allSeats = [];
        for (let rowChar = 'A'; rowChar <= maxRow; rowChar = String.fromCharCode(rowChar.charCodeAt(0) + 1)) {
            for (let col = 1; col <= maxCol; col++) {
                allSeats.push(`${rowChar}${col}`);
            }
        }

        // Get permanently booked seats from MongoDB
        const bookedSeats = showtime.seats.map(seat => `${seat.row}${seat.number}`);

        // Get temporarily locked seats from Redis
        const lockedSeatsData = await SeatLockService.getLockedSeats(showtimeId);
        const lockedSeats = lockedSeatsData.map(lock => lock.seat);

        // Calculate available seats
        const availableSeats = allSeats.filter(seat => 
            !bookedSeats.includes(seat) && !lockedSeats.includes(seat)
        );

        res.status(200).json({
            success: true,
            data: {
                totalSeats: allSeats.length,
                availableSeats,
                bookedSeats,
                lockedSeats: lockedSeatsData,
                seatPlan: {
                    rows: maxRow,
                    columns: maxCol
                }
            }
        });
    } catch (error) {
        console.error('Error fetching available seats:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching available seats',
            error: error.message
        });
    }
};

/**
 * Check booking status for polling (used by client after Stripe redirect)
 * GET /api/booking/status/:sessionId
 */
exports.getBookingStatus = async (req, res) => {
    try {
        const { sessionId } = req.params;

        // First check if booking exists in database
        const booking = await Booking.findOne({ 'payment.sessionId': sessionId });
        if (booking) {
            // Clean up any stale Redis data since booking is confirmed
            try {
                await redisClient.del(`booking:${sessionId}`);
            } catch (redisError) {
                // Ignore cleanup errors
            }

            return res.json({
                success: true,
                status: 'confirmed',
                bookingId: booking.bookingId,
                data: booking
            });
        }

        // Check if webhook is still processing (booking data in Redis)
        const bookingData = await redisClient.get(`booking:${sessionId}`);
        if (bookingData) {
            return res.json({
                success: true,
                status: 'processing',
                message: 'Payment confirmed, booking being processed'
            });
        }

        // Check if payment was successful but webhook hasn't processed yet
        try {
            const session = await stripe.checkout.sessions.retrieve(sessionId);
            if (session.payment_status === 'paid') {
                return res.json({
                    success: true,
                    status: 'processing',
                    message: 'Payment confirmed, booking being processed'
                });
            }
        } catch (stripeError) {
            // Log Stripe error for debugging but don't expose to client
        }

        res.json({
            success: true,
            status: 'not_found',
            message: 'Booking not found'
        });

    } catch (error) {
        console.error('❌ [BOOKING] Error checking booking status:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};
