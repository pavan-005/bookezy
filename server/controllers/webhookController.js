const stripe = require('stripe')(process.env.STRIPE_SECRET);
const Booking = require('../models/Booking');
const Showtime = require('../models/Showtime');
const User = require('../models/User');
const { redisClient } = require('../config/redis');
const { addBookingJob } = require('../workers/bookingWorker');
const { nanoid, customAlphabet } = require('nanoid');
const SeatLockService = require('../services/seatLockService');

/**
 * Handle Stripe webhooks
 * POST /webhook
 */
exports.handleWebhook = async (req, res) => {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    try {
        // Verify webhook signature
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
    }

    try {
        // Handle the event
        switch (event.type) {
            case 'checkout.session.completed':
                await handleCheckoutSessionCompleted(event.data.object);
                break;

            case 'payment_intent.succeeded':
                await handlePaymentIntentSucceeded(event.data.object);
                break;

            case 'payment_intent.payment_failed':
                await handlePaymentIntentFailed(event.data.object);
                break;

            default:
                // Unhandled event type - no action needed
                break;
        }

        res.json({ received: true });
    } catch (error) {
        console.error('Error processing webhook:', error);
        res.status(500).json({ error: 'Webhook processing failed' });
    }
};

/**
 * Handle successful checkout session completion
 */
async function handleCheckoutSessionCompleted(session) {

    try {
        // Extract metadata from session
        const { showtimeId, userId, seats: seatsJson } = session.metadata;

        if (!showtimeId || !userId || !seatsJson) {
            console.error('Missing required metadata in checkout session');
            return;
        }

        const seats = JSON.parse(seatsJson);

        // Verify showtime exists
        const showtime = await Showtime.findById(showtimeId).populate('screen');
        if (!showtime) {
            console.error('Showtime not found:', showtimeId);
            return;
        }

        // Convert seats to identifiers
        const seatIdentifiers = seats.map(seat => {
            if (typeof seat === 'string') return seat;
            if (seat.row && seat.number) return `${seat.row}${seat.number}`;
            throw new Error('Invalid seat format');
        });

        // Check if seats are still available
        const bookedSeats = showtime.seats.filter(seat =>
            seatIdentifiers.some(seatId => {
                const match = seatId.match(/([A-Za-z]+)(\d+)/);
                if (!match) return false;
                const [, row, number] = match;
                return seat.row === row && seat.number === parseInt(number, 10);
            })
        );

        if (bookedSeats.length > 0) {
            console.error('Seats already booked:', bookedSeats.map(s => `${s.row}${s.number}`));
            // TODO: Handle refund if seats are taken
            return;
        }

        // Release any existing locks
        try {
            await SeatLockService.releaseSeats(showtimeId, seatIdentifiers, userId);
        } catch (error) {
            // Lock release failed - may have already expired, continue processing
        }

        // Calculate total amount
        const screen = showtime.screen;
        const totalAmount = screen.pricePerSeat * seats.length;

        // Generate booking IDs - use tempBookingId from Stripe metadata if available
        const tempBookingId = session.metadata?.tempBookingId;
        const bookingId = tempBookingId || `BK${Date.now()}${nanoid(9)}`;

        // Generate unique booking code
        let bookingCode;
        let isUnique = false;
        while (!isUnique) {
            bookingCode = customAlphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 8)();
            const existingBooking = await Booking.findOne({ bookingCode });
            if (!existingBooking) {
                isUnique = true;
            }
        }

        // Prepare seat data
        const seatData = seatIdentifiers.map(seatId => {
            const match = seatId.match(/([A-Za-z]+)(\d+)/);
            if (!match) throw new Error('Invalid seat format');
            const [, row, number] = match;
            return {
                row,
                number: parseInt(number, 10),
                user: userId
            };
        });

        // Add seats to showtime (permanently booked)
        showtime.seats.push(...seatData);
        await showtime.save();

        // Create booking record
        const booking = new Booking({
            userId,
            showId: showtimeId,
            seats: seatData,
            bookingId,
            bookingCode,
            status: 'confirmed',
            payment: {
                provider: 'stripe',
                sessionId: session.id,
                paymentIntentId: session.payment_intent,
                amount: totalAmount,
                currency: session.currency.toUpperCase(),
                status: 'successful',
                paymentMethod: session.payment_method_types?.[0] || 'card',
                transactionId: session.payment_intent, // Use Stripe's payment intent ID as transaction ID
                paidAt: new Date(session.created * 1000), // Convert Unix timestamp
                webhookVerified: true
            }
        });

        await booking.save();

        // Store booking info in Redis temporarily for frontend polling
        // This bridges the gap between webhook processing and database confirmation
        const bookingInfo = {
            bookingId,
            bookingCode,
            totalAmount,
            seats: seatData,
            showtime: {
                id: showtime._id,
                movie: showtime.movie,
                screen: showtime.screen,
                showtime: showtime.showtime
            },
            payment: booking.payment
        };

        await redisClient.setex(
            `booking:${session.id}`,
            300, // 5 minutes (reduced from 1 hour)
            JSON.stringify(bookingInfo)
        );

        // Schedule confirmation email
        try {
            await addBookingJob('send-confirmation-email', {
                userId,
                bookingId,
                bookingCode,
                showtimeId
            });
        } catch (emailError) {
            console.error('❌ Failed to schedule confirmation email:', emailError);
        }

        // Clean up Redis data after a short delay to allow for polling
        setTimeout(async () => {
            try {
                await redisClient.del(`booking:${session.id}`);
            } catch (redisError) {
                console.error('⚠️ Failed to clean up Redis booking data:', redisError.message);
            }
        }, 5 * 60 * 1000); // Clean up after 5 minutes

    } catch (error) {
        console.error('Error processing checkout session completed:', error);
        throw error;
    }
}

/**
 * Handle successful payment intent
 */
async function handlePaymentIntentSucceeded(paymentIntent) {
    // Additional processing if needed
}

/**
 * Handle failed payment intent
 */
async function handlePaymentIntentFailed(paymentIntent) {
    // Handle failed payments - could notify user, log for analysis, etc.
}

/**
 * Get booking details after webhook processing
 * GET /webhook/booking/:sessionId
 */
exports.getBookingDetails = async (req, res) => {
    try {
        const { sessionId } = req.params;

        const bookingData = await redisClient.get(`booking:${sessionId}`);
        if (!bookingData) {
            return res.status(404).json({
                success: false,
                message: 'Booking details not found or expired'
            });
        }

        const booking = JSON.parse(bookingData);

        // Clean up Redis data after retrieval since booking should be confirmed by now
        try {
            await redisClient.del(`booking:${sessionId}`);
        } catch (redisError) {
            // Ignore cleanup errors
        }

        res.json({
            success: true,
            data: booking
        });

    } catch (error) {
        console.error('❌ [WEBHOOK] Error retrieving booking details:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};
