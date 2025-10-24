const { Queue, Worker } = require('bullmq');
const { redisClient } = require('../config/redis');
const SeatLockService = require('../services/seatLockService');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Showtime = require('../models/Showtime');
const { sendEmail } = require('../services/emailService');

/**
 * Background Worker for Booking System
 * Handles async tasks like:
 * - Releasing expired seat locks
 * - Sending confirmation emails
 * - Processing refunds
 * - Cleanup expired bookings
 */

// Create booking queue
const bookingQueue = new Queue('booking-queue', {
    connection: redisClient,
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000
        },
        removeOnComplete: {
            count: 100, // Keep last 100 completed jobs
            age: 24 * 3600 // Keep for 24 hours
        },
        removeOnFail: {
            age: 7 * 24 * 3600 // Keep failed jobs for 7 days
        }
    }
});

// Add job to queue
const addBookingJob = async (jobName, data, delay = 0) => {
    try {
        const jobId = `${jobName}-${data.showtimeId || data.bookingId || 'unknown'}-${Date.now()}`;
        
        const job = await bookingQueue.add(jobName, data, {
            delay,
            jobId
        });
        
        return job;
    } catch (error) {
        console.error(`❌ Error adding job ${jobName}:`, error);
        throw error; // Re-throw so calling code knows it failed
    }
};

const createBookingWorker = () => {
    try {
        if (!redisClient || redisClient.status !== 'ready') {
            console.warn('⚠️  Redis not ready - skipping worker initialization');
            return null;
        }

        console.log('🔧 Initializing booking worker...');

        bookingWorker = new Worker('booking-queue', async (job) => {
            try {
                switch (job.name) {
                    case 'release-expired-lock':
                        await releaseExpiredLock(job.data);
                        break;

                    case 'send-confirmation-email':
                        await sendConfirmationEmail(job.data);
                        break;

                    case 'process-refund':
                        await processRefund(job.data);
                        break;

                    case 'cleanup-expired-bookings':
                        await cleanupExpiredBookings(job.data);
                        break;

                    default:
                        console.warn(`⚠️  Unknown job type: ${job.name}`);
                }

                console.log(`✅ Job completed successfully: ${job.name} (ID: ${job.id})`);
            } catch (error) {
                console.error(`❌ Job failed: ${job.name} (ID: ${job.id})`, error);
                throw error; // Re-throw to trigger retry
            }
        }, {
            connection: redisClient,
            concurrency: 5, // Process 5 jobs concurrently
            limiter: {
                max: 10, // Max 10 jobs
                duration: 1000 // per second
            }
        });

        // Worker event handlers
        bookingWorker.on('completed', (job) => {
            console.log(`✅ Worker completed job: ${job.name} (ID: ${job.id})`);
        });

        bookingWorker.on('failed', (job, err) => {
            console.error(`❌ Worker failed job: ${job?.name || 'unknown'} (ID: ${job?.id}) - ${err.message}`);
        });

        bookingWorker.on('error', (err) => {
            console.error('❌ Worker error:', err);
        });

        console.log('✅ Booking worker initialized successfully!');
        return bookingWorker;
    } catch (error) {
        console.error('❌ Error creating booking worker:', error);
        return null;
    }
};

// Job Handlers

/**
 * Release expired seat lock if booking not confirmed
 */
async function releaseExpiredLock(data) {
    const { showtimeId, seats, userId } = data;

    // Background job: Checking expired lock
    // Job data

    // Check if seats are still locked and get TTL
    const seatsToRelease = [];
    
    for (const seat of seats) {
        const lockKey = `seat_lock:${showtimeId}:${seat}`;
        const lockData = await redisClient.get(lockKey);
        
        if (lockData) {
            const parsedData = JSON.parse(lockData);
            if (parsedData.userId === userId) {
                // Check TTL - if > 0, lock is still active, don't release
                const ttl = await redisClient.ttl(lockKey);
                // Seat TTL
                
                if (ttl <= 0) {
                    // Lock has expired, add to release list
                    seatsToRelease.push(seat);
                } else {
                    // Seat still has time remaining, skipping release
                }
            } else {
                // Seat owned by different user
            }
        } else {
            // Seat not locked
        }
    }

    // Seats to release (TTL expired)

    if (seatsToRelease.length > 0) {
        const releaseResult = await SeatLockService.releaseSeats(
            showtimeId,
            seatsToRelease,
            userId
        );

        // Released expired locks

        // Update any pending bookings to expired status
        await Booking.updateMany(
            {
                userId,
                showId: showtimeId,
                status: 'pending',
                'seats.row': { $in: seatsToRelease.map(s => s.match(/([A-Za-z]+)/)[0]) }
            },
            {
                $set: { status: 'expired' }
            }
        );
        
        // Updated pending bookings to expired status
    } else {
        // No locks to release (still active or already released)
    }
}

/**
 * Send booking confirmation email
 */
async function sendConfirmationEmail(data) {
    const { userId, bookingId, bookingCode, showtimeId } = data;

    try {
        // Get booking details
        const booking = await Booking.findOne({ bookingId })
            .populate({
                path: 'showId',
                populate: [
                    { path: 'movie' },
                    { path: 'screen', 
                      populate: { path: 'cinema' }
                    }
                ]
            });

        if (!booking) {
            console.error('❌ Booking not found for confirmation email:', bookingId);
            return;
        }

        // Get user details
        const user = await User.findById(userId);
        if (!user) {
            console.error('❌ User not found for confirmation email:', userId);
            return;
        }

        // Prepare email content
        const showtime = booking.showId;
        const movie = showtime.movie;
        const screen = showtime.screen;
        const cinema = screen.cinema;
        
        const showDate = new Date(showtime.showtime).toLocaleString('en-US', {
            dateStyle: 'full',
            timeStyle: 'short'
        });

        const seats = booking.seats.map(s => `${s.row}${s.number}`).join(', ');

        const emailSubject = `Booking Confirmed - ${movie.name}`;
        const emailBody = `
            <h2 style="color: #333; margin-bottom: 20px; text-align: center;">✅ Booking Confirmed!</h2>
            <h3 style="color: #333; margin-top: 0; text-align: center;">Hello ${user.name}!</h3>
            <p style="color: #666; font-size: 16px; margin-bottom: 30px;">Your booking has been confirmed successfully! Here are your booking details:</p>
            
           <div style="
  background: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  margin: 20px 0;
  border-left: 4px solid #00e5ff;
  font-family: Arial, sans-serif;
  color: #333;
">
  <h3 style="margin-top: 0; margin-bottom: 15px; color: #333;">Booking Details:</h3>

  <table style="
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  ">
    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold; width: 35%;">Booking ID:</td>
      <td style="
        padding: 8px 0;
        color: #333;
        word-wrap: break-word;
        overflow-wrap: break-word;
        white-space: normal;
      ">${bookingId}</td>
    </tr>

    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold;">Booking Code:</td>
      <td style="
        padding: 8px 0;
        color: #333;
        font-family: monospace;
        font-weight: bold;
        font-size: 18px;
        word-wrap: break-word;
        overflow-wrap: break-word;
        white-space: normal;
      ">${bookingCode}</td>
    </tr>

    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold;">Movie:</td>
      <td style="
        padding: 8px 0;
        color: #333;
        word-wrap: break-word;
        overflow-wrap: break-word;
        white-space: normal;
      ">${movie.name}</td>
    </tr>

    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold;">Cinema:</td>
      <td style="padding: 8px 0; color: #333;">
        ${cinema ? `${cinema.name}, ${cinema.location}` : 'Cinema'}
      </td>
    </tr>

    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold;">Screen:</td>
      <td style="padding: 8px 0; color: #333;">Screen ${screen.number}</td>
    </tr>

    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold;">Show Time:</td>
      <td style="
        padding: 8px 0;
        color: #333;
        word-wrap: break-word;
        overflow-wrap: break-word;
        white-space: normal;
      ">${showDate}</td>
    </tr>

    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold;">Seats:</td>
      <td style="
        padding: 8px 0;
        color: #333;
        word-wrap: break-word;
        overflow-wrap: break-word;
        white-space: normal;
      ">${seats}</td>
    </tr>

    <tr>
      <td style="padding: 8px 0; color: #666; font-weight: bold;">Total Amount:</td>
      <td style="
        padding: 8px 0;
        color: #333;
        font-weight: bold;
      ">₹${booking.payment.amount}</td>
    </tr>
  </table>
</div>

            
            <div style="background: #e8f4fd; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #bee5eb;">
                <p style="margin: 0; color: #0c5460; font-weight: bold;">📱 Important:</p>
                <p style="margin: 10px 0 0 0; color: #0c5460;">Please show this booking code at the cinema entrance. You can also show this email on your mobile device.</p>
            </div>
            
            <p style="color: #666; font-size: 16px; margin-top: 30px;">Thank you for choosing Bookezy! Enjoy your movie! 🍿</p>
        `;

        console.log(`📧 Sending confirmation email for booking: ${bookingId}`);
        await sendEmail(user.email, emailSubject, emailBody);
        console.log('✅ Confirmation email sent successfully for booking:', bookingId);
    } catch (error) {
        console.error('❌ Error sending confirmation email:', error);
        throw error; // Trigger retry
    }
}

/**
 * Process refund for cancelled booking
 */
async function processRefund(data) {
    const { bookingId, userId, amount } = data;

    try {
        const booking = await Booking.findOne({ bookingId })
            .populate({
                path: 'showId',
                populate: [
                    { path: 'movie' },
                    { path: 'screen', 
                      populate: { path: 'cinema' }
                    }
                ]
            });
        
        if (!booking) {
            console.error('❌ Booking not found for refund:', bookingId);
            return;
        }

        // In production, integrate with payment gateway (Stripe, Razorpay, etc.)
        // For now, just update status
        booking.status = 'refunded';
        booking.payment.status = 'refunded';
        booking.payment.refundedAt = new Date();
        await booking.save();

        console.log('✅ Booking status updated to refunded:', bookingId);

        // Send refund notification email
        const user = await User.findById(userId);
        if (user) {
            const movie = booking.showId.movie;
            const screen = booking.showId.screen;
            const cinema = screen.cinema;
            const showDate = new Date(booking.showId.showtime).toLocaleString('en-US', {
                dateStyle: 'full',
                timeStyle: 'short'
            });

            const emailSubject = '💰 Booking Cancelled - Refund Processed';
            const emailBody = `
                <h2 style="color: #333; margin-bottom: 20px;">💰 Refund Processed</h2>
                <p style="color: #666; font-size: 16px; margin-bottom: 20px;">Dear ${user.name},</p>
                <p style="color: #666; font-size: 16px; margin-bottom: 30px;">Your booking has been cancelled successfully and a refund has been initiated.</p>
                
                <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
                    <h3 style="color: #333; margin-top: 0; margin-bottom: 15px;">Cancelled Booking Details:</h3>
                    <table style="width: 100%; border-collapse: collapse;">
                        <tr><td style="padding: 8px 0; color: #666; font-weight: bold;">Booking ID:</td><td style="padding: 8px 0; color: #333;">${bookingId}</td></tr>
                        <tr><td style="padding: 8px 0; color: #666; font-weight: bold;">Movie:</td><td style="padding: 8px 0; color: #333;">${movie.name}</td></tr>
                        <tr><td style="padding: 8px 0; color: #666; font-weight: bold;">Cinema:</td><td style="padding: 8px 0; color: #333;">${cinema ? `${cinema.name}, ${cinema.location}` : 'Cinema'}</td></tr>
                        <tr><td style="padding: 8px 0; color: #666; font-weight: bold;">Show Time:</td><td style="padding: 8px 0; color: #333;">${showDate}</td></tr>
                        <tr><td style="padding: 8px 0; color: #666; font-weight: bold;">Refund Amount:</td><td style="padding: 8px 0; color: #28a745; font-weight: bold;">₹${amount}</td></tr>
                    </table>
                </div>
                
                <div style="background: #d4edda; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #c3e6cb;">
                    <p style="margin: 0; color: #155724; font-weight: bold;">💳 Refund Information:</p>
                    <p style="margin: 10px 0 0 0; color: #155724;">The refund amount of ₹${amount} will be credited to your original payment method within 5-7 business days.</p>
                </div>
                
                <p style="color: #666; font-size: 16px; margin-top: 30px;">If you have any questions about your refund, please contact our support team.</p>
                <p style="color: #666; font-size: 16px;">Thank you for using Bookezy!</p>
            `;

            console.log(`📧 Sending refund notification email for booking: ${bookingId}`);
            await sendEmail(user.email, emailSubject, emailBody);
            console.log('✅ Refund notification email sent successfully for booking:', bookingId);
        } else {
            console.error('❌ User not found for refund notification:', userId);
        }

        console.log('✅ Refund processed successfully for booking:', bookingId);
    } catch (error) {
        console.error('❌ Error processing refund:', error);
        throw error;
    }
}

/**
 * Cleanup expired pending bookings
 */
async function cleanupExpiredBookings(data) {
    try {
        const expiryTime = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes ago

        // Find pending bookings older than 10 minutes
        const expiredBookings = await Booking.find({
            status: 'pending',
            createdAt: { $lt: expiryTime }
        });

        // Found expired pending bookings

        for (const booking of expiredBookings) {
            booking.status = 'expired';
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
        }

        // Cleaned up expired bookings
    } catch (error) {
        console.error('❌ Error cleaning up expired bookings:', error);
        throw error;
    }
}

// Schedule recurring cleanup job (every 5 minutes)
const scheduleCleanupJob = async () => {
    try {
        await bookingQueue.add(
            'cleanup-expired-bookings',
            {},
            {
                repeat: {
                    pattern: '*/5 * * * *' // Every 5 minutes
                }
            }
        );
        // Scheduled recurring cleanup job
    } catch (error) {
        console.error('❌ Error scheduling cleanup job:', error);
    }
};

// Close worker gracefully
const closeWorker = async () => {
    if (bookingWorker) {
        await bookingWorker.close();
        // Booking worker closed
    }
    await bookingQueue.close();
    // Booking queue closed
};

module.exports = {
    bookingQueue,
    createBookingWorker,
    addBookingJob,
    scheduleCleanupJob,
    closeWorker
};
