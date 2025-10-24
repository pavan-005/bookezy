const Redis = require('ioredis');

// Track shutdown state to avoid showing disconnection warnings during graceful shutdown
let isShuttingDown = false;

// Redis client configuration
const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null, // Required for BullMQ
    retryStrategy(times) {
        const delay = Math.min(times * 50, 2000);
        return delay;
    },
    reconnectOnError(err) {
        const targetError = 'READONLY';
        if (err.message.includes(targetError)) {
            // Only reconnect when the error contains "READONLY"
            return true;
        }
        return false;
    },
    enableReadyCheck: true,
    lazyConnect: false
};

// Create Redis client
const redisClient = new Redis(redisConfig);

// Redis event handlers
redisClient.on('connect', () => {
    console.log('✅ Redis client connected');
});

redisClient.on('ready', () => {
    console.log('✅ Redis client ready to accept commands');
});

redisClient.on('error', (err) => {
    console.error('❌ Redis client error:', err.message);
    if (process.env.NODE_ENV === 'production') {
        // In production, log but don't crash
        console.error('⚠️  Redis connection issues - seat locking may be degraded');
    }
});

redisClient.on('close', () => {
    if (!isShuttingDown) {
        console.warn('⚠️  Redis connection lost unexpectedly - seat locking may be degraded');
    }
});

redisClient.on('reconnecting', () => {
    // Redis client reconnecting
});

// Graceful shutdown handler
const closeRedis = async () => {
    try {
        await redisClient.quit();
        console.log('✅ Redis connection closed gracefully');
    } catch (err) {
        console.error('❌ Error closing Redis connection:', err);
        redisClient.disconnect();
    }
};

// Test connection
const testConnection = async () => {
    try {
        await redisClient.ping();
        console.log('✅ Redis PING successful');
        return true;
    } catch (err) {
        console.error('❌ Redis PING failed:', err.message);
        if (process.env.NODE_ENV === 'production') {
            console.error('🚨 Production requires Redis connection');
            throw err;
        } else {
            console.error('⚠️  Development mode: continuing without Redis');
            return false;
        }
    }
};

module.exports = {
    redisClient,
    closeRedis,
    testConnection,
    setShutdownFlag: (value) => { isShuttingDown = value; }
};
