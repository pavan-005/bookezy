const { redisClient } = require('../config/redis');

/**
 * Seat Lock Service
 * Manages temporary seat locks in Redis to prevent double bookings
 * Locks expire automatically after 5 minutes (300 seconds)
 */

const LOCK_TTL = 300; // 5 minutes in seconds
const LOCK_PREFIX = 'seat_lock:';

class SeatLockService {
    /**
     * Generate Redis key for seat lock
     * @param {string} showtimeId - The showtime ID
     * @param {string} seatId - The seat identifier (e.g., "A1", "B5")
     * @returns {string} Redis key
     */
    static getLockKey(showtimeId, seatId) {
        return `${LOCK_PREFIX}${showtimeId}:${seatId}`;
    }

    /**
     * Lock seats for a user temporarily
     * @param {string} showtimeId - The showtime ID
     * @param {Array<string>} seats - Array of seat identifiers (e.g., ["A1", "A2"])
     * @param {string} userId - The user ID attempting to lock seats
     * @returns {Promise<Object>} Result with success status and failed seats
     */
    static async lockSeats(showtimeId, seats, userId) {
        const results = {
            success: true,
            lockedSeats: [],
            failedSeats: [],
            lockExpiry: Date.now() + (LOCK_TTL * 1000)
        };

        try {
            // Check Redis connection
            if (!redisClient || redisClient.status !== 'ready') {
                console.error('Redis client not ready');
                return {
                    success: false,
                    error: 'Seat locking service unavailable',
                    lockedSeats: [],
                    failedSeats: seats
                };
            }

            // Try to lock each seat
            for (const seat of seats) {
                const lockKey = this.getLockKey(showtimeId, seat);
                
                // Use SET with NX (only set if not exists) and EX (expiry)
                const lockData = {
                    userId,
                    lockedAt: Date.now(),
                    expiresAt: Date.now() + (LOCK_TTL * 1000)
                };
                // Creating lock for seat
                const locked = await redisClient.set(
                    lockKey,
                    JSON.stringify(lockData),
                    'EX',
                    LOCK_TTL,
                    'NX' // Only set if key doesn't exist
                );

                if (locked === 'OK') {
                    results.lockedSeats.push(seat);
                } else {
                    // Seat is already locked, check if it's locked by the same user
                    const existingLock = await redisClient.get(lockKey);
                    if (existingLock) {
                        const lockData = JSON.parse(existingLock);
                        if (lockData.userId === userId) {
                            // User already has this seat locked - extend the lock
                            await redisClient.expire(lockKey, LOCK_TTL);
                            results.lockedSeats.push(seat);
                        } else {
                            results.failedSeats.push(seat);
                        }
                    } else {
                        results.failedSeats.push(seat);
                    }
                }
            }

            // If any seats failed to lock, we consider it a failure
            if (results.failedSeats.length > 0) {
                results.success = false;
                // Release any successfully locked seats
                await this.releaseSeats(showtimeId, results.lockedSeats, userId);
                results.lockedSeats = [];
            }

            return results;
        } catch (error) {
            console.error('Error locking seats:', error);
            // Try to release any locks we may have acquired
            if (results.lockedSeats.length > 0) {
                await this.releaseSeats(showtimeId, results.lockedSeats, userId);
            }
            return {
                success: false,
                error: error.message,
                lockedSeats: [],
                failedSeats: seats
            };
        }
    }

    /**
     * Release seat locks
     * @param {string} showtimeId - The showtime ID
     * @param {Array<string>} seats - Array of seat identifiers
     * @param {string} userId - The user ID (optional, for verification)
     * @returns {Promise<Object>} Result with release status
     */
    static async releaseSeats(showtimeId, seats, userId = null) {
        try {
            if (!redisClient || redisClient.status !== 'ready') {
                console.error('Redis client not ready');
                return { success: false, error: 'Seat locking service unavailable' };
            }

            const releasedSeats = [];
            const failedSeats = [];

            for (const seat of seats) {
                const lockKey = this.getLockKey(showtimeId, seat);
                
                if (userId) {
                    // Verify the lock belongs to this user before releasing
                    const existingLock = await redisClient.get(lockKey);
                    if (existingLock) {
                        const lockData = JSON.parse(existingLock);
                        if (lockData.userId === userId) {
                            await redisClient.del(lockKey);
                            releasedSeats.push(seat);
                        } else {
                            failedSeats.push(seat);
                        }
                    }
                } else {
                    // Force release without user verification
                    await redisClient.del(lockKey);
                    releasedSeats.push(seat);
                }
            }

            return {
                success: true,
                releasedSeats,
                failedSeats
            };
        } catch (error) {
            console.error('Error releasing seats:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Check if seats are locked
     * @param {string} showtimeId - The showtime ID
     * @param {Array<string>} seats - Array of seat identifiers
     * @returns {Promise<Object>} Object with seat availability info
     */
    static async checkSeats(showtimeId, seats) {
        try {
            if (!redisClient || redisClient.status !== 'ready') {
                return {
                    available: seats,
                    locked: [],
                    details: {}
                };
            }

            const available = [];
            const locked = [];
            const details = {};

            for (const seat of seats) {
                const lockKey = this.getLockKey(showtimeId, seat);
                const lockData = await redisClient.get(lockKey);
                
                if (lockData) {
                    locked.push(seat);
                    details[seat] = JSON.parse(lockData);
                } else {
                    available.push(seat);
                }
            }

            return { available, locked, details };
        } catch (error) {
            console.error('Error checking seats:', error);
            return {
                available: seats,
                locked: [],
                details: {},
                error: error.message
            };
        }
    }

    /**
     * Get all locked seats for a showtime
     * @param {string} showtimeId - The showtime ID
     * @returns {Promise<Array>} Array of locked seats
     */
    static async getLockedSeats(showtimeId) {
        try {
            if (!redisClient || redisClient.status !== 'ready') {
                return [];
            }

            const pattern = `${LOCK_PREFIX}${showtimeId}:*`;
            const keys = await redisClient.keys(pattern);
            
            const lockedSeats = [];
            // Found lock keys for showtime
            for (const key of keys) {
                const seat = key.split(':').pop();
                const lockData = await redisClient.get(key);
                if (lockData) {
                    const parsedData = JSON.parse(lockData);
                    // Lock data for seat
                    lockedSeats.push({
                        seat,
                        ...parsedData
                    });
                }
            }

            // Returning locked seats
            return lockedSeats;
        } catch (error) {
            console.error('Error getting locked seats:', error);
            return [];
        }
    }

    /**
     * Extend lock duration for seats
     * @param {string} showtimeId - The showtime ID
     * @param {Array<string>} seats - Array of seat identifiers
     * @param {string} userId - The user ID
     * @returns {Promise<Object>} Result with extended seats
     */
    static async extendLock(showtimeId, seats, userId) {
        try {
            if (!redisClient || redisClient.status !== 'ready') {
                return { success: false, error: 'Seat locking service unavailable' };
            }

            // Extending locks for user
            const extendedSeats = [];
            const failedSeats = [];

            for (const seat of seats) {
                const lockKey = this.getLockKey(showtimeId, seat);
                const existingLock = await redisClient.get(lockKey);
                
                if (existingLock) {
                    const lockData = JSON.parse(existingLock);
                    if (lockData.userId === userId) {
                        const newExpiry = Date.now() + (LOCK_TTL * 1000);
                        await redisClient.expire(lockKey, LOCK_TTL);
                        // Extended lock for seat
                        extendedSeats.push(seat);
                    } else {
                        // Cannot extend lock for seat - owned by different user
                        failedSeats.push(seat);
                    }
                } else {
                    // Cannot extend lock for seat - lock not found
                    failedSeats.push(seat);
                }
            }

            // Extension result
            return {
                success: failedSeats.length === 0,
                extendedSeats,
                failedSeats,
                newExpiry: Date.now() + (LOCK_TTL * 1000)
            };
        } catch (error) {
            console.error('Error extending lock:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Clear all locks for a showtime (admin function)
     * @param {string} showtimeId - The showtime ID
     * @returns {Promise<number>} Number of locks cleared
     */
    static async clearShowtimeLocks(showtimeId) {
        try {
            if (!redisClient || redisClient.status !== 'ready') {
                return 0;
            }

            const pattern = `${LOCK_PREFIX}${showtimeId}:*`;
            const keys = await redisClient.keys(pattern);
            
            if (keys.length > 0) {
                await redisClient.del(...keys);
            }
            
            return keys.length;
        } catch (error) {
            console.error('Error clearing showtime locks:', error);
            return 0;
        }
    }
}

module.exports = SeatLockService;
