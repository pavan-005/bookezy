const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const mongoose = require('mongoose');
const mongoSanitize = require('express-mongo-sanitize');
const helmet = require('helmet');
const xss = require('xss-clean');
const dotenv = require('dotenv');

dotenv.config();

// Global error handlers
process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    console.error('Stack:', err.stack);
    process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
    process.exit(1);
});

const authRouter = require('./routes/auth');
const cinemaRouter = require('./routes/cinema');
const screenRouter = require('./routes/screen');
const movieRouter = require('./routes/movie');
const showtimeRouter = require('./routes/showtime');
const bannerRouter = require('./routes/banner');
const favoriteRouter = require('./routes/favorite');
const bookingRouter = require('./routes/booking');
const webhookRouter = require('./routes/webhook');

// Import Redis and worker
const { testConnection, closeRedis, setShutdownFlag } = require('./config/redis');
const { createBookingWorker, scheduleCleanupJob, closeWorker } = require('./workers/bookingWorker');

// Import models
const User = require('./models/User');
const Showtime = require('./models/Showtime');
const Screen = require('./models/Screen');

// Import middleware
const auth = require('./middleware/auth');
const stripeService = require('./services/stripeService');

// Connect to MongoDB with improved error handling
mongoose.connect(process.env.DATABASE, { 
  autoIndex: process.env.NODE_ENV !== 'production' // Only auto-index in development
})
  .then(async () => {
    console.log('✅ MongoDB connected successfully!');
    
    // Initialize Redis connection
    try {
      const redisConnected = await testConnection();
      if (redisConnected) {
        console.log('✅ Redis initialized successfully!');
        
        // Start background worker
        const worker = createBookingWorker();
        if (worker) {
            // Schedule recurring cleanup jobs
            await scheduleCleanupJob();
        } else {
            // Worker not started - Redis unavailable
        }
      }
    } catch (err) {
      console.error('❌ Redis initialization failed:', err.message);
      if (process.env.NODE_ENV === 'production') {
        console.error('🚨 Production requires Redis connection');
        process.exit(1);
      } else {
        // Development mode: continuing without Redis seat locking
      }
    }
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
    console.error('Please check your DATABASE environment variable.');
    
    if (process.env.NODE_ENV === 'production') {
      console.error('🚨 Production server cannot continue without database connection');
      process.exit(1);
    } else {
      console.error('⚠️  Development server will continue without database...');
    }
  });

// Handle mongoose connection events
mongoose.connection.on('error', (err) => {
    console.error('Mongoose runtime error:', err);
});

mongoose.connection.on('disconnected', () => {
    if (!isShuttingDown) {
        console.warn('⚠️  MongoDB connection lost unexpectedly - database operations may be affected');
    }
});

const app = express();

// Webhook routes must be before JSON parsing middleware
app.use('/webhooks', webhookRouter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
// Production-safe CORS configuration
const corsOptions = {
    origin: function (origin, callback) {
        if (process.env.NODE_ENV === 'development') {
            // Allow all origins in development
            callback(null, true);
        } else {
            // Production: check against TRUSTED_ORIGINS
            const allowedOrigins = process.env.TRUSTED_ORIGINS?.split(',') || [];
            
            if (!origin) {
                // Allow requests with no origin (mobile apps, etc.)
                callback(null, true);
            } else if (allowedOrigins.includes(origin)) {
                callback(null, true);
            } else {
                // CORS: Blocked origin
                callback(new Error('Not allowed by CORS'));
            }
        }
    },
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-CSRF-Token']
};

app.use(cors(corsOptions));

// Request logging middleware
app.use((req, res, next) => {
    // Request logging
    next();
});

app.use(morgan('dev'));
app.use(mongoSanitize());

// Configure helmet with environment-specific security policies
app.use(helmet({
    // Production-safe Cross-Origin-Opener-Policy
    crossOriginOpenerPolicy: { 
        policy: process.env.NODE_ENV === 'production' ? "same-origin-allow-popups" : "unsafe-none" 
    },
    // Enable COEP in production for better security
    crossOriginEmbedderPolicy: process.env.NODE_ENV === 'production' ? { policy: "credentialless" } : false,
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: [
                "'self'", 
                process.env.NODE_ENV === 'development' ? "'unsafe-inline'" : null,
                "https://accounts.google.com",
                "https://apis.google.com"
            ].filter(Boolean),
            styleSrc: [
                "'self'", 
                process.env.NODE_ENV === 'development' ? "'unsafe-inline'" : null,
                "https://accounts.google.com"
            ].filter(Boolean),
            imgSrc: ["'self'", "data:", "https:", "https://lh3.googleusercontent.com"], // Google profile pictures
            connectSrc: [
                "'self'", 
                "https://accounts.google.com",
                "https://www.googleapis.com"
            ],
            frameSrc: ["'self'", "https://accounts.google.com"],
            objectSrc: ["'none'"],
            upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
        },
    },
}));

app.use(xss());

app.use('/auth', authRouter);
app.use('/api/cinema', cinemaRouter);
app.use('/api/screen', screenRouter);
app.use('/api/movie', movieRouter);
app.use('/api/showtime', showtimeRouter);
app.use('/banner', bannerRouter);
app.use('/api/favorite', favoriteRouter);
app.use('/api/booking', bookingRouter);

// Test email endpoint (development only)
if (process.env.NODE_ENV === 'development') {
    const { sendEmail } = require('./services/emailService');
    
    app.post('/test-email', async (req, res) => {
        try {
            const { email } = req.body;
            
            if (!email) {
                return res.status(400).json({
                    success: false,
                    message: 'Email address is required'
                });
            }
            
            const testSubject = '✅ Test Email from Bookezy';
            const testBody = `
                <h2>🎬 Email Service Test</h2>
                <p>This is a test email to verify that the email service is working correctly.</p>
                <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
                <p>If you received this email, the email notifications and refund processing features should be working properly!</p>
            `;
            
            await sendEmail(email, testSubject, testBody);
            
            res.json({
                success: true,
                message: 'Test email sent successfully!',
                sentTo: email
            });
        } catch (error) {
            console.error('❌ Test email failed:', error);
            res.status(500).json({
                success: false,
                message: 'Failed to send test email',
                error: error.message
            });
        }
    });
}

// Health check endpoint
app.get('/health', (req, res) => {
    const healthCheck = {
        uptime: process.uptime(),
        message: 'OK',
        timestamp: Date.now(),
        environment: process.env.NODE_ENV || 'development',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    };
    
    try {
        res.status(200).json(healthCheck);
    } catch (error) {
        healthCheck.message = error;
        res.status(503).json(healthCheck);
    }
});

// API info endpoint
app.get('/', (req, res) => {
    res.json({
        message: '🎬 Cinema Booking API',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        endpoints: {
            health: '/health',
            auth: '/auth',
            movies: '/api/movie',
            cinemas: '/api/cinema',
            showtimes: '/api/showtime',
            favorites: '/api/favorite'
        }
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    console.error('Stack:', err.stack);
    console.error('Request:', req.method, req.url);

    // Don't leak error details in production
    const isDevelopment = process.env.NODE_ENV !== 'production';

    res.status(500).json({
        message: 'Something went wrong!',
        ...(isDevelopment && { error: err.message, stack: err.stack })
    });
});

app.post("/create-checkout-session", auth.protect, async (req, res) => {
    const { products, showtimeId, seats } = req.body;
    const userId = req.user.id;

    try {
        // Get user email for Stripe checkout
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Verify seats are still locked for this user
        if (!seats || !Array.isArray(seats) || seats.length === 0) {
            return res.status(400).json({ error: 'Seats are required' });
        }

        // Fetch showtime details with movie, screen, and cinema information
        const showtime = await Showtime.findById(showtimeId)
            .populate({
                path: 'movie',
                select: 'name'
            })
            .populate({
                path: 'screen',
                populate: {
                    path: 'cinema',
                    select: 'name location'
                }
            });

        if (!showtime) {
            return res.status(404).json({ error: 'Showtime not found' });
        }

        // Format showtime details
        const showtimeDate = new Date(showtime.showtime).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const showtimeTime = new Date(showtime.showtime).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });

        const movieName = showtime.movie?.name || 'Movie';
        const cinemaName = showtime.screen?.cinema?.name || 'Cinema';
        const screenNumber = showtime.screen?.number || '';
        const screenInfo = screenNumber ? `Screen ${screenNumber}` : '';
        const location = showtime.screen?.cinema?.location || '';

        // Create booking details string for all seats
        const bookingDetails = `${movieName} at ${cinemaName}${screenInfo ? ` (${screenInfo})` : ''}${location ? `, ${location}` : ''}\n${showtimeDate} at ${showtimeTime}`;

        // Format products with description
        const formattedProducts = products.map((product) => ({
            ...product,
            description: bookingDetails
        }));

        // Get the origin from environment or request
        const clientOrigin = process.env.CLIENT_URL || 'http://localhost:5173';
        
        // Create Stripe checkout session using the service
        const result = await stripeService.createCheckoutSession({
            products: formattedProducts,
            showtimeId: showtimeId,
            seats: seats,
            userEmail: user.email,
            userId: userId,
            successUrl: `${clientOrigin}/purchase/${showtimeId}?session_id={CHECKOUT_SESSION_ID}`,
            cancelUrl: `${clientOrigin}/purchase/${showtimeId}`
        });

        res.json({ 
            id: result.sessionId,
            clientSecret: result.clientSecret,
            url: result.url
        });
    } catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json({ error: 'Failed to create checkout session' });
    }
});

// Get Stripe session details (for fallback booking confirmation)
app.get("/stripe-session/:sessionId", auth.protect, async (req, res) => {
    const { sessionId } = req.params;

    try {
        const sessionData = await stripeService.getSessionDetails(sessionId);
        res.json(sessionData);
    } catch (error) {
        console.error('Error retrieving Stripe session:', error);
        res.status(500).json({ error: 'Failed to retrieve session details' });
    }
});

// For development: redirect non-API routes to frontend dev server
if (process.env.NODE_ENV !== 'production') {
    app.get('*', (req, res) => {
        // Check if this is an API request by looking at the path
        const isApiRequest = req.path.startsWith('/auth/') ||
                            req.path.startsWith('/api/cinema/') ||
                            req.path.startsWith('/api/screen/') ||
                            req.path.startsWith('/api/movie/') ||
                            req.path.startsWith('/api/showtime/') ||
                            req.path.startsWith('/api/favorite/') ||
                            req.path.startsWith('/api/booking/') ||
                            req.path.startsWith('/banner/') ||
                            req.path === '/create-checkout-session' ||
                            req.path === '/health';
        
        // If it's not an API request, redirect to frontend
        if (!isApiRequest) {
            return res.redirect(`http://localhost:5173${req.path}`);
        }
        
        // If it's an API request that didn't match any handler, return 404
        res.status(404).json({ message: 'API route not found' });
    });
}

if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, '../client/dist')));
    
    // Catch-all handler for production: send back React's index.html file
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, '../client/dist/index.html'));
    });
}

// 404 handler - only for unmatched routes
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 8001;
const server = app.listen(PORT, () => {
    console.log('\n🚀 Bookezy Server Started!');
    console.log(`📍 Mode: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🌐 Port: ${PORT}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
});

// Track shutdown state to avoid showing disconnection warnings during graceful shutdown
let isShuttingDown = false;

// Graceful shutdown
const gracefulShutdown = async (signal) => {
    isShuttingDown = true; // Set flag to prevent disconnection warnings
    setShutdownFlag(true); // Set Redis shutdown flag
    // Signal received. Shutting down gracefully
    server.close(async () => {
        // HTTP server closed
        
        // Close worker and Redis
        try {
            await closeWorker();
            await closeRedis();
        } catch (err) {
            console.error('⚠️  Error closing worker/Redis:', err.message);
        }
        
        // Close MongoDB
        try {
            await mongoose.connection.close();
            console.log('✅ MongoDB connection closed gracefully');
        } catch (err) {
            console.error('⚠️  Error closing MongoDB:', err.message);
        }
        
        // Process terminated gracefully
        process.exit(0);
    });
    
    // Force shutdown after 10 seconds
    setTimeout(() => {
        console.error('⚠️  Forcing shutdown after timeout');
        process.exit(1);
    }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle unhandled rejections that weren't caught earlier
process.on('unhandledRejection', (err, promise) => {
    console.error('🚨 Unhandled Promise Rejection:', err.message);
    console.error('Stack:', err.stack);
    server.close(() => {
        process.exit(1);
    });
});
