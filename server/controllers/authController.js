const User = require('../models/User')
const Booking = require('../models/Booking')
const bcrypt = require('bcryptjs')
const { generateOTP, sendOTPEmail } = require('../services/emailService')
const { redisClient } = require('../config/redis')

// Rate limiting for OTP requests (max 15 requests per 30 minutes per email)
const otpRateLimit = new Map()

// Cleanup expired OTP rate limit entries every 30 minutes
setInterval(() => {
	const now = Date.now()
	for (const [key, data] of otpRateLimit.entries()) {
		if (now - data.resetTime > 1800000) { // 30 minutes
			otpRateLimit.delete(key)
		}
	}
}, 1800000) // Run every 30 minutes

// Helper function to check OTP rate limit
const checkOTPRateLimit = (identifier) => {
	const now = Date.now()
	const key = `otp_${identifier}` // identifier is now email address
	const limit = 15 // max 15 OTP requests per 30 minutes
	const window = 1800000 // 30 minutes in milliseconds

	if (!otpRateLimit.has(key)) {
		otpRateLimit.set(key, { count: 1, resetTime: now + window })
		return { allowed: true, remaining: limit - 1 }
	}

	const data = otpRateLimit.get(key)
	if (now > data.resetTime) {
		// Reset window
		otpRateLimit.set(key, { count: 1, resetTime: now + window })
		return { allowed: true, remaining: limit - 1 }
	}

	if (data.count >= limit) {
		return { allowed: false, remaining: 0, resetTime: data.resetTime }
	}

	data.count++
	return { allowed: true, remaining: limit - data.count }
}

// Helper function to parse JWT expiration string to milliseconds
const parseJwtExpirationToMs = (expirationStr) => {
  const match = expirationStr.match(/^(\d+)([smhd])$/)
  if (!match) return 365 * 24 * 60 * 60 * 1000 // Default to 1 year

  const value = parseInt(match[1])
  const unit = match[2]

  switch (unit) {
    case 's': return value * 1000 // seconds
    case 'm': return value * 60 * 1000 // minutes
    case 'h': return value * 60 * 60 * 1000 // hours
    case 'd': return value * 24 * 60 * 60 * 1000 // days
    default: return 365 * 24 * 60 * 60 * 1000 // default to 1 year
  }
}
//@desc    Clear pending registration data
//@route   POST /auth/clear-pending-registration
//@access  Public
exports.clearPendingRegistration = async (req, res, next) => {
	try {
		const { email } = req.body
		if (email) {
			const emailKey = `registration:${email.toLowerCase().trim()}`
			await redisClient.del(emailKey)
		}
		res.status(200).json({
			success: true,
			message: 'Pending registration cleared'
		})
	} catch (err) {
		console.error('Clear pending registration error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while clearing pending registration'
		})
	}
}
//@desc    Reset password
//@desc		Login user
//@route	POST /auth/login
//@access	Public
exports.login = async (req, res, next) => {
	try {
		const { email, password, rememberMe } = req.body
		//Validate email & password
		if (!email || !password) {
			return res.status(400).json('Please provide an email and password')
		}
		//Check for user
		const user = await User.findOne({ email }).select('+password')
		if (!user) {
			return res.status(400).json('Invalid credentials')
		}
		//Check if password matches
		const isMatch = await user.matchPassword(password)
		if (!isMatch) {
			return res.status(401).json('Invalid credentials')
		}
		sendTokenResponse(user, 200, res, rememberMe)
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//Get token from model, create cookie and send response
const sendTokenResponse = async (user, statusCode, res, rememberMe = false) => {
	//Create tokens
	const token = user.getSignedJwtToken(rememberMe)
	const refreshToken = rememberMe ? user.getSignedRefreshToken(rememberMe) : null
	// Save refresh token to user only for "Stay logged in" users
	if (rememberMe) {
		const refreshExpirationStr = process.env.JWT_REFRESH_EXPIRE_REMEMBER || '365d'
		const refreshExpirationMs = parseJwtExpirationToMs(refreshExpirationStr)
		user.refreshToken = refreshToken
		user.refreshTokenExpires = new Date(Date.now() + refreshExpirationMs)
		await user.save({ validateBeforeSave: false })
	}
	const options = {
		expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000),
		httpOnly: true
	}
	if (process.env.NODE_ENV === 'production') {
		options.secure = true
	}
	res.status(statusCode).cookie('token', token, options).json({
		success: true,
		token,
		refreshToken,
		id: user._id,
		name: user.name,
		email: user.email,
		role: user.role
	})
}
//@desc		Refresh access token
//@route 	POST /auth/refresh
//@access	Public
exports.refreshToken = async (req, res, next) => {
	try {
		const { refreshToken } = req.body
		if (!refreshToken) {
			return res.status(400).json({
				success: false,
				message: 'Refresh token is required'
			})
		}
		// Verify refresh token
		const decoded = User.verifyRefreshToken(refreshToken)
		if (!decoded) {
			return res.status(401).json({
				success: false,
				message: 'Invalid refresh token'
			})
		}
		// Find user and check if refresh token matches and hasn't expired
		const user = await User.findById(decoded.id)
		if (!user || user.refreshToken !== refreshToken || user.refreshTokenExpires < Date.now()) {
			return res.status(401).json({
				success: false,
				message: 'Refresh token expired or invalid'
			})
		}
		// Generate new tokens (maintain session behavior for refresh)
		sendTokenResponse(user, 200, res, false)
	} catch (error) {
		res.status(500).json({
			success: false,
			message: 'Server error during token refresh'
		})
	}
}
//@desc		Get current Logged in user
//@route 	POST /auth/me
//@access	Private
exports.getMe = async (req, res, next) => {
	try {
		const user = await User.findById(req.user.id)
		res.status(200).json({
			success: true,
			data: user
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Get user's tickets
//@route 	POST /auth/tickets
//@access	Private
exports.getTickets = async (req, res, next) => {
	try {
		const user = await User.findById(req.user.id, { deletedTickets: 1 })
		// Get all bookings for this user with populated data
		let bookings = await Booking.find({ 
			userId: req.user.id,
			showId: { $exists: true, $ne: null } // Only get bookings with valid showId
		})
			.populate({
				path: 'showId',
				populate: [
					{ path: 'movie', model: 'Movie' },
					{ 
						path: 'screen', 
						model: 'Screen',
						populate: { path: 'cinema', model: 'Cinema' }
					}
				]
			})
			.sort({ bookingDate: -1 })
		bookings = bookings.map(booking => booking.toObject())
		// Transform the data to match frontend expectations
		const transformedBookings = bookings.map(booking => {
			// Handle cases where showId is null or populate failed
			const showtimeData = booking.showId || {
				showtime: null,
				movie: null,
				screen: null,
				isRelease: false
			}
			const transformed = {
				...booking,
				showtime: showtimeData, // Alias showId as showtime for frontend compatibility
				showId: undefined // Remove the original showId field
			}
			return transformed
		})
		// Filter out soft-deleted tickets
		const activeTickets = transformedBookings.filter(booking =>
			!user.deletedTickets.includes(booking.bookingId)
		)
		res.status(200).json({
			success: true,
			data: { ...user.toObject(), tickets: activeTickets }
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Log user out / clear cookie
//@route 	GET /auth/logout
//@access	Private
exports.logout = async (req, res, next) => {
	try {
		res.cookie('token', 'none', {
			expires: new Date(Date.now() + 10 * 1000),
			httpOnly: true
		})
		res.status(200).json({
			success: true
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Get All user
//@route 	POST /auth/user
//@access	Private Admin
exports.getAll = async (req, res, next) => {
	try {
		const users = await User.find()
		// Get booking counts for each user
		const usersWithBookingCounts = await Promise.all(
			users.map(async (user) => {
				const bookingCount = await Booking.countDocuments({
					userId: user._id
				})
				return {
					...user.toObject(),
					tickets: [], // Keep empty array for UI compatibility
					bookingCount
				}
			})
		)
		res.status(200).json({
			success: true,
			data: usersWithBookingCounts
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Delete user
//@route 	DELETE /auth/user/:id
//@access	Private Admin
exports.deleteUser = async (req, res, next) => {
	try {
		const user = await User.findByIdAndDelete(req.params.id)
		if (!user) {
			return res.status(400).json({ success: false })
		}
		res.status(200).json({ success: true })
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc     Update user
//@route    PUT /auth/user/:id
//@access   Private
exports.updateUser = async (req, res, next) => {
	try {
		const user = await User.findByIdAndUpdate(req.params.id, req.body, {
			new: true,
			runValidators: true
		})
		if (!user) {
			return res.status(400).json({ success: false, message: `User not found with id of ${req.params.id}` })
		}
		res.status(200).json({ success: true, data: user })
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Get user profile
//@route 	GET /auth/profile
//@access	Private
exports.getProfile = async (req, res, next) => {
	try {
		const user = await User.findById(req.user.id).select('-password')
		if (!user) {
			return res.status(404).json({ success: false, message: 'User not found' })
		}
		res.status(200).json(user)
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Update user name
//@route 	PUT /auth/profile/name
//@access	Private
exports.updateName = async (req, res, next) => {
	try {
		const { name } = req.body
		if (!name) {
			return res.status(400).json({ success: false, message: 'Name is required' })
		}
		// Validate name format
		const trimmedName = name.trim()
		if (trimmedName.length < 2) {
			return res.status(400).json({ success: false, message: 'Name must be at least 2 characters long' })
		}
		if (trimmedName.length > 50) {
			return res.status(400).json({ success: false, message: 'Name must be less than 50 characters' })
		}
		if (!/^[a-zA-Z]+(?:\s[a-zA-Z]+)*$/.test(trimmedName)) {
			return res.status(400).json({ success: false, message: 'Name can only contain letters and single spaces between words' })
		}
		if (/\s\s/.test(trimmedName)) {
			return res.status(400).json({ success: false, message: 'Name cannot contain consecutive spaces' })
		}
		const user = await User.findByIdAndUpdate(
			req.user.id,
			{ name: trimmedName },
			{ new: true, runValidators: true }
		).select('-password')
		if (!user) {
			return res.status(404).json({ success: false, message: 'User not found' })
		}
		res.status(200).json({ success: true, data: user })
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Update user email
//@route 	PUT /auth/profile/email
//@access	Private
exports.updateEmail = async (req, res, next) => {
	try {
		const { email } = req.body
		if (!email) {
			return res.status(400).json({ success: false, message: 'Email is required' })
		}
		// Check if email is already taken by another user
		const existingUser = await User.findOne({ email, _id: { $ne: req.user.id } })
		if (existingUser) {
			return res.status(400).json({ success: false, message: 'Email is already taken' })
		}
		const user = await User.findByIdAndUpdate(
			req.user.id,
			{ email },
			{ new: true, runValidators: true }
		).select('-password')
		if (!user) {
			return res.status(404).json({ success: false, message: 'User not found' })
		}
		res.status(200).json({ success: true, data: user })
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Change user password
//@route 	PUT /auth/profile/password
//@access	Private
exports.changePassword = async (req, res, next) => {
	try {
		const { currentPassword, newPassword } = req.body
		if (!currentPassword || !newPassword) {
			return res.status(400).json({ 
				success: false, 
				message: 'Current password and new password are required' 
			})
		}
		if (newPassword.length < 6) {
			return res.status(400).json({ 
				success: false, 
				message: 'New password must be at least 6 characters long' 
			})
		}
		// Get user with password
		const user = await User.findById(req.user.id).select('+password')
		if (!user) {
			return res.status(404).json({ success: false, message: 'User not found' })
		}
		// Check if current password is correct
		const isMatch = await user.matchPassword(currentPassword)
		if (!isMatch) {
			return res.status(400).json({ 
				success: false, 
				message: 'Current password is incorrect' 
			})
		}
		// Update password
		user.password = newPassword
		await user.save()
		res.status(200).json({ success: true, message: 'Password changed successfully' })
	} catch (err) {
		res.status(400).json({ success: false, message: err })
	}
}
//@desc		Soft delete a ticket for user
//@route	PUT /auth/delete-ticket/:ticketId
//@access	Private
exports.softDeleteTicket = async (req, res, next) => {
	try {
		const { ticketId } = req.params
		const userId = req.user.id
		// Find the user
		const user = await User.findById(userId)
		if (!user) {
			return res.status(404).json({ success: false, message: 'User not found' })
		}
		// Check if booking exists for this user
		const booking = await Booking.findOne({ bookingId: ticketId, userId: userId })
		if (!booking) {
			return res.status(404).json({ success: false, message: 'Ticket not found' })
		}
		// Check if ticket is already soft-deleted
		if (user.deletedTickets.includes(ticketId)) {
			return res.status(400).json({ success: false, message: 'Ticket already deleted' })
		}
		// Add ticket to deletedTickets array
		user.deletedTickets.push(ticketId)
		await user.save()
		res.status(200).json({
			success: true,
			message: 'Ticket deleted successfully',
			data: { deletedTicketId: ticketId }
		})
	} catch (err) {
		res.status(400).json({ success: false, message: err.message })
	}
}
//@desc    Send OTP for password reset
//@route   POST /auth/send-otp
//@access  Public
exports.sendOTP = async (req, res, next) => {
	try {
	const { email } = req.body

	// Check rate limit by email instead of IP
	const rateLimitResult = checkOTPRateLimit(email.toLowerCase().trim())
	if (!rateLimitResult.allowed) {
		const resetDate = new Date(rateLimitResult.resetTime)
		return res.status(429).json({
			success: false,
			message: `Too many OTP requests. Try again after ${resetDate.toLocaleTimeString()}.`
		})
	}

	// Validate input
		if (!email) {
			return res.status(400).json({
				success: false,
				message: 'Please provide an email address'
			})
		}
		// Check if user exists with this email
		const user = await User.findOne({ email })
		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'No user found with this email address'
			})
		}
		// Generate OTP
		const otp = generateOTP()
		const otpExpires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

		// Redis key for password reset OTP
		const otpKey = `password_reset:${email.toLowerCase().trim()}`

		// Store OTP data in Redis
		const otpData = {
			email: email.toLowerCase().trim(),
			userId: user._id.toString(),
			userName: user.name,
			otp: otp,
			otpExpires: otpExpires.toISOString(),
			otpAttempts: 0,
			createdAt: new Date().toISOString()
		}

		try {
			await redisClient.setex(otpKey, 900, JSON.stringify(otpData)) // 15 minutes TTL
		} catch (redisError) {
			console.error('Redis error storing password reset OTP:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while storing OTP data'
			})
		}

		// Send OTP email
		try {
			await sendOTPEmail(email, otp, user.name)
			res.status(200).json({
				success: true,
				message: 'OTP sent successfully to your email',
				data: {
					email: user.email,
					expiresIn: '10 minutes'
				}
			})
		} catch (emailError) {
			console.error('Failed to send OTP email:', emailError)
			// Clear OTP from Redis if email fails
			try {
				await redisClient.del(otpKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup Redis after email error:', redisCleanupError)
			}
			return res.status(500).json({
				success: false,
				message: 'Failed to send OTP email. Please try again.'
			})
		}
	} catch (err) {
		console.error('Send OTP error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while sending OTP'
		})
	}
}
//@desc    Verify OTP for password reset
//@route   POST /auth/verify-otp
//@access  Public
exports.verifyOTP = async (req, res, next) => {
	try {
		const { email, otp } = req.body
		// Validate input
		if (!email || !otp) {
			return res.status(400).json({
				success: false,
				message: 'Please provide email and OTP'
			})
		}

		// Redis key for password reset OTP
		const otpKey = `password_reset:${email.toLowerCase().trim()}`

		// Get OTP data from Redis
		let otpData
		try {
			const existingData = await redisClient.get(otpKey)
			if (!existingData) {
				return res.status(400).json({
					success: false,
					message: 'No OTP found. Please request a new OTP.'
				})
			}
			otpData = JSON.parse(existingData)
		} catch (redisError) {
			console.error('Redis error in verifyOTP:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while verifying OTP'
			})
		}

		// Check if OTP has expired
		const otpExpiresDate = new Date(otpData.otpExpires)
		if (otpExpiresDate < new Date()) {
			// Clear expired OTP
			try {
				await redisClient.del(otpKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup expired OTP:', redisCleanupError)
			}
			return res.status(400).json({
				success: false,
				message: 'OTP has expired. Please request a new OTP.'
			})
		}

		// Check OTP attempts (max 3 attempts)
		if (otpData.otpAttempts >= 3) {
			// Clear OTP after too many attempts
			try {
				await redisClient.del(otpKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup OTP after max attempts:', redisCleanupError)
			}
			return res.status(400).json({
				success: false,
				message: 'Too many failed attempts. Please request a new OTP.'
			})
		}

		// Verify OTP
		if (otpData.otp !== otp) {
			otpData.otpAttempts += 1
			try {
				await redisClient.setex(otpKey, 900, JSON.stringify(otpData))
			} catch (redisUpdateError) {
				console.error('Failed to update OTP attempts in Redis:', redisUpdateError)
			}
			const remainingAttempts = 3 - otpData.otpAttempts
			return res.status(400).json({
				success: false,
				message: `Invalid OTP. ${remainingAttempts} attempts remaining.`
			})
		}

		res.status(200).json({
			success: true,
			message: 'OTP verified successfully'
		})
	} catch (err) {
		console.error('OTP verification error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while verifying OTP'
		})
	}
}
//@desc    Send OTP for registration email verification
//@route   POST /auth/send-registration-otp
//@access  Public
exports.sendRegistrationOTP = async (req, res, next) => {
	try {
		const { name, email, password, role = 'user' } = req.body

		// Check rate limit by email instead of IP
		const rateLimitResult = checkOTPRateLimit(email.toLowerCase().trim())
		if (!rateLimitResult.allowed) {
			const resetDate = new Date(rateLimitResult.resetTime)
			return res.status(429).json({
				success: false,
				message: `Too many OTP requests. Try again after ${resetDate.toLocaleTimeString()}.`
			})
		}

		// Validate input
		if (!name || !email || !password) {
			return res.status(400).json({
				success: false,
				message: 'Please provide name, email and password'
			})
		}
		// Check if user already exists
		const existingUser = await User.findOne({ email: email.toLowerCase().trim() })
		if (existingUser) {
			return res.status(400).json({
				success: false,
				message: 'User with this email already exists'
			})
		}
		// Redis key for pending registration
		const emailKey = `registration:${email.toLowerCase().trim()}`

		// Check if there's already a pending registration for this email
		let pendingData
		try {
			const existingData = await redisClient.get(emailKey)
			if (existingData) {
				pendingData = JSON.parse(existingData)
				// Update existing pending registration data
				pendingData.name = name.trim()
				pendingData.password = await bcrypt.hash(password, 10) // Hash password before storing
				pendingData.role = role
			} else {
				// Create pending registration data
				pendingData = {
					name: name.trim(),
					email: email.toLowerCase().trim(),
					password: await bcrypt.hash(password, 10), // Hash password before storing
					role,
					otp: null,
					otpExpires: null,
					otpAttempts: 0,
					createdAt: new Date()
				}
			}
		} catch (redisError) {
			console.error('Redis error in sendRegistrationOTP:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while processing registration'
			})
		}

		// Generate OTP
		const otp = generateOTP()
		const otpExpires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
		// Save OTP to pending data
		pendingData.otp = otp
		pendingData.otpExpires = otpExpires.toISOString()
		pendingData.otpAttempts = 0

		// Store in Redis with 15-minute TTL (10 min OTP + 5 min buffer)
		try {
			await redisClient.setex(emailKey, 900, JSON.stringify(pendingData))
		} catch (redisError) {
			console.error('Redis error storing registration data:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while storing registration data'
			})
		}

		// Send OTP email
		try {
			await sendOTPEmail(email, otp, name, 'registration')
			res.status(200).json({
				success: true,
				message: 'Registration OTP sent successfully to your email',
				data: {
					email: pendingData.email,
					expiresIn: '10 minutes'
				}
			})
		} catch (emailError) {
			console.error('Failed to send registration OTP email:', emailError)
			// Clear pending data if email fails
			try {
				await redisClient.del(emailKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup Redis after email error:', redisCleanupError)
			}
			return res.status(500).json({
				success: false,
				message: 'Failed to send OTP email. Please try again.'
			})
		}
	} catch (err) {
		console.error('Send registration OTP error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while sending registration OTP'
		})
	}
}
//@desc    Verify registration OTP and create user account
//@route   POST /auth/verify-registration-otp
//@access  Public
exports.verifyRegistrationOTP = async (req, res, next) => {
	try {
		const { email, otp } = req.body
		// Validate input
		if (!email || !otp) {
			return res.status(400).json({
				success: false,
				message: 'Please provide email and OTP'
			})
		}
		// Redis key for pending registration
		const emailKey = `registration:${email.toLowerCase().trim()}`

		// Find pending registration data
		let pendingData
		try {
			const existingData = await redisClient.get(emailKey)
			if (!existingData) {
				return res.status(404).json({
					success: false,
					message: 'No registration request found. Please start registration again.'
				})
			}
			pendingData = JSON.parse(existingData)
		} catch (redisError) {
			console.error('Redis error in verifyRegistrationOTP:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while verifying registration'
			})
		}

		// Check if OTP has expired
		const otpExpiresDate = new Date(pendingData.otpExpires)
		if (otpExpiresDate < new Date()) {
			// Clear expired pending data
			try {
				await redisClient.del(emailKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup expired registration data:', redisCleanupError)
			}
			return res.status(400).json({
				success: false,
				message: 'Registration OTP has expired. Please start registration again.'
			})
		}

		// Check OTP attempts (max 3 attempts)
		if (pendingData.otpAttempts >= 3) {
			// Clear pending data after too many attempts
			try {
				await redisClient.del(emailKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup registration data after max attempts:', redisCleanupError)
			}
			return res.status(400).json({
				success: false,
				message: 'Too many failed attempts. Please start registration again.'
			})
		}

		// Verify OTP
		if (pendingData.otp !== otp) {
			pendingData.otpAttempts += 1
			try {
				await redisClient.setex(emailKey, 900, JSON.stringify(pendingData))
			} catch (redisUpdateError) {
				console.error('Failed to update OTP attempts in Redis:', redisUpdateError)
			}
			const remainingAttempts = 3 - pendingData.otpAttempts
			return res.status(400).json({
				success: false,
				message: `Invalid OTP. ${remainingAttempts} attempts remaining.`
			})
		}

		// Create the actual user account
		const user = await User.create({
			name: pendingData.name,
			email: pendingData.email,
			password: pendingData.password,
			role: pendingData.role,
			verified: true // Mark as verified since email ownership is confirmed via OTP
		})

		// Clear pending data
		try {
			await redisClient.del(emailKey)
		} catch (redisCleanupError) {
			console.error('Failed to cleanup registration data after successful verification:', redisCleanupError)
		}

		sendTokenResponse(user, 201, res, true) // Auto-login with remember me for OTP-verified registrations
	} catch (err) {
		console.error('Registration OTP verification error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while verifying registration OTP'
		})
	}
}
//@desc    Send OTP for email update verification
//@route   POST /auth/send-email-update-otp
//@access  Private
exports.sendEmailUpdateOTP = async (req, res, next) => {
	try {
		const { newEmail } = req.body
		const userId = req.user.id

		// Check rate limit by new email instead of IP
		const rateLimitResult = checkOTPRateLimit(newEmail.toLowerCase().trim())
		if (!rateLimitResult.allowed) {
			const resetDate = new Date(rateLimitResult.resetTime)
			return res.status(429).json({
				success: false,
				message: `Too many OTP requests. Try again after ${resetDate.toLocaleTimeString()}.`
			})
		}

		// Validate input
		if (!newEmail) {
			return res.status(400).json({
				success: false,
				message: 'Please provide a new email address'
			})
		}
		// Validate email format
		const emailRegex = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
		if (!emailRegex.test(newEmail)) {
			return res.status(400).json({
				success: false,
				message: 'Please provide a valid email address'
			})
		}
		// Get current user
		const user = await User.findById(userId)
		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found'
			})
		}
		// Check if new email is different from current email
		if (user.email.toLowerCase() === newEmail.toLowerCase()) {
			return res.status(400).json({
				success: false,
				message: 'New email must be different from current email'
			})
		}
		// Check if new email is already taken
		const existingUser = await User.findOne({ email: newEmail.toLowerCase() })
		if (existingUser) {
			return res.status(400).json({
				success: false,
				message: 'This email address is already registered'
			})
		}
		// Check if there's already a pending email update for this user
		const emailKey = `email_update:${userId}`
		let pendingData
		try {
			const existingData = await redisClient.get(emailKey)
			if (existingData) {
				pendingData = JSON.parse(existingData)
				// Update existing pending data
				pendingData.newEmail = newEmail.toLowerCase()
			} else {
				// Create pending email update data
				pendingData = {
					userId: userId,
					currentEmail: user.email,
					newEmail: newEmail.toLowerCase(),
					otp: null,
					otpExpires: null,
					otpAttempts: 0,
					createdAt: new Date()
				}
			}
		} catch (redisError) {
			console.error('Redis error in sendEmailUpdateOTP:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while processing email update'
			})
		}

		// Generate OTP
		const otp = generateOTP()
		const otpExpires = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
		// Save OTP to pending data
		pendingData.otp = otp
		pendingData.otpExpires = otpExpires.toISOString()
		pendingData.otpAttempts = 0

		// Store in Redis with 15-minute TTL (10 min OTP + 5 min buffer)
		try {
			await redisClient.setex(emailKey, 900, JSON.stringify(pendingData))
		} catch (redisError) {
			console.error('Redis error storing email update data:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while storing email update data'
			})
		}

		// Send OTP email to NEW email address
		try {
			await sendOTPEmail(newEmail, otp, user.name, 'email-update')
			res.status(200).json({
				success: true,
				message: 'Verification code sent to your new email address',
				data: {
					newEmail: newEmail,
					expiresIn: '10 minutes'
				}
			})
		} catch (emailError) {
			console.error('Failed to send email update OTP:', emailError)
			// Clear pending data if email fails
			try {
				await redisClient.del(emailKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup Redis after email error:', redisCleanupError)
			}
			return res.status(500).json({
				success: false,
				message: 'Failed to send verification code. Please try again.'
			})
		}
	} catch (err) {
		console.error('Send email update OTP error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while sending verification code'
		})
	}
}
//@desc    Verify email update OTP and update user email
//@route   POST /auth/verify-email-update-otp
//@access  Private
exports.verifyEmailUpdateOTP = async (req, res, next) => {
	try {
		const { otp } = req.body
		const userId = req.user.id
		// Validate input
		if (!otp) {
			return res.status(400).json({
				success: false,
				message: 'Please provide the verification code'
			})
		}
		// Find pending email update data
		const emailKey = `email_update:${userId}`
		let pendingData
		try {
			const existingData = await redisClient.get(emailKey)
			if (!existingData) {
				return res.status(404).json({
					success: false,
					message: 'No email update request found. Please start the email update process again.'
				})
			}
			pendingData = JSON.parse(existingData)
		} catch (redisError) {
			console.error('Redis error in verifyEmailUpdateOTP:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while verifying email update'
			})
		}

		// Check if OTP has expired
		const otpExpiresDate = new Date(pendingData.otpExpires)
		if (otpExpiresDate < new Date()) {
			// Clear expired pending data
			try {
				await redisClient.del(emailKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup expired email update data:', redisCleanupError)
			}
			return res.status(400).json({
				success: false,
				message: 'Verification code has expired. Please request a new one.'
			})
		}

		// Check OTP attempts (max 3 attempts)
		if (pendingData.otpAttempts >= 3) {
			// Clear pending data after too many attempts
			try {
				await redisClient.del(emailKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup email update data after max attempts:', redisCleanupError)
			}
			return res.status(400).json({
				success: false,
				message: 'Too many failed attempts. Please start the email update process again.'
			})
		}

		// Verify OTP
		if (pendingData.otp !== otp) {
			pendingData.otpAttempts += 1
			try {
				await redisClient.setex(emailKey, 900, JSON.stringify(pendingData))
			} catch (redisUpdateError) {
				console.error('Failed to update OTP attempts in Redis:', redisUpdateError)
			}
			const remainingAttempts = 3 - pendingData.otpAttempts
			return res.status(400).json({
				success: false,
				message: `Invalid verification code. ${remainingAttempts} attempts remaining.`
			})
		}

		// Update user email
		const user = await User.findByIdAndUpdate(
			userId,
			{ email: pendingData.newEmail },
			{ new: true, runValidators: true }
		)
		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'User not found'
			})
		}

		// Clear pending data
		try {
			await redisClient.del(emailKey)
		} catch (redisCleanupError) {
			console.error('Failed to cleanup email update data after successful verification:', redisCleanupError)
		}
		res.status(200).json({
			success: true,
			message: 'Email updated successfully',
			data: {
				user: {
					id: user._id,
					name: user.name,
					email: user.email,
					role: user.role
				}
			}
		})
	} catch (err) {
		console.error('Email update OTP verification error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while verifying email update'
		})
	}
}
//@desc    Reset password
//@route   PUT /auth/reset-password
//@access  Public
exports.resetPassword = async (req, res, next) => {
	try {
		const { email, otp, newPassword } = req.body
		// Validate input
		if (!email || !otp || !newPassword) {
			return res.status(400).json({
				success: false,
				message: 'Please provide email, OTP, and new password'
			})
		}

		// Validate new password
		if (newPassword.length < 6) {
			return res.status(400).json({
				success: false,
				message: 'New password must be at least 6 characters long'
			})
		}

		// Redis key for password reset OTP
		const otpKey = `password_reset:${email.toLowerCase().trim()}`

		// Get OTP data from Redis
		let otpData
		try {
			const existingData = await redisClient.get(otpKey)
			if (!existingData) {
				return res.status(400).json({
					success: false,
					message: 'Invalid or expired OTP. Please request a new OTP.'
				})
			}
			otpData = JSON.parse(existingData)
		} catch (redisError) {
			console.error('Redis error in resetPassword:', redisError)
			return res.status(500).json({
				success: false,
				message: 'Server error while resetting password'
			})
		}

		// Verify OTP
		if (otpData.otp !== otp) {
			return res.status(400).json({
				success: false,
				message: 'Invalid OTP'
			})
		}

		// Check if OTP is expired
		const otpExpiresDate = new Date(otpData.otpExpires)
		if (otpExpiresDate < new Date()) {
			// Clear expired OTP
			try {
				await redisClient.del(otpKey)
			} catch (redisCleanupError) {
				console.error('Failed to cleanup expired OTP:', redisCleanupError)
			}
			return res.status(400).json({
				success: false,
				message: 'OTP has expired'
			})
		}

		// Find user by email to update password
		const user = await User.findOne({ email: email.toLowerCase().trim() })
		if (!user) {
			return res.status(404).json({
				success: false,
				message: 'No user found with this email'
			})
		}

		// Set the new password (the pre-save middleware will hash it automatically)
		user.password = newPassword
		await user.save()

		// Clear OTP from Redis after successful reset
		try {
			await redisClient.del(otpKey)
		} catch (redisCleanupError) {
			console.error('Failed to cleanup OTP after password reset:', redisCleanupError)
		}

		res.status(200).json({
			success: true,
			message: 'Password reset successfully'
		})
	} catch (err) {
		console.error('Reset password error:', err)
		res.status(500).json({
			success: false,
			message: 'Server error while resetting password'
		})
	}
}
//@desc    Validate email for password reset
//@route   POST /auth/validate-email
//@access  Public
exports.validateEmail = async (req, res, next) => {
	try {
		const { email } = req.body
		// Validate input
		if (!email) {
			return res.status(400).json({ 
				success: false, 
				message: 'Please provide an email address' 
			})
		}
		// Check if user exists with this email
		const user = await User.findOne({ email })
		if (!user) {
			return res.status(404).json({ 
				success: false, 
				message: 'No user found with this email address' 
			})
		}
		res.status(200).json({
			success: true,
			message: 'Email validated successfully',
			data: {
				email: user.email,
				name: user.name
			}
		})
	} catch (err) {
		console.error('Email validation error:', err)
		res.status(500).json({ 
			success: false, 
			message: 'Server error while validating email' 
		})
	}
}
//@desc    Google OAuth login/register
//@route   POST /auth/google
//@access  Public
exports.googleAuth = async (req, res, next) => {
	try {
		const { OAuth2Client } = require('google-auth-library');
		const { credential } = req.body;
		if (!credential) {
			return res.status(400).json({
				success: false,
				message: 'Google credential is required'
			});
		}
		// Verify the Google token
		const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
		const ticket = await client.verifyIdToken({
			idToken: credential,
			audience: process.env.GOOGLE_CLIENT_ID,
		});
		const payload = ticket.getPayload();
		const { sub: googleId, email, name, picture, email_verified } = payload;
		// Check if user already exists
		let user = await User.findOne({ 
			$or: [
				{ googleId },
				{ email: email.toLowerCase().trim() }
			]
		});
		if (user) {
			// Update existing user with Google info if not already set
			if (!user.googleId) {
				user.googleId = googleId;
				user.picture = picture;
				user.verified = email_verified;
				await user.save();
			}
		} else {
			// Create new user
			user = await User.create({
				name: name.trim(),
				email: email.toLowerCase().trim(),
				googleId,
				picture,
				verified: email_verified,
				role: 'user'
			});
		}
		// Generate tokens and send response
		sendTokenResponse(user, 200, res, true); // Auto-login with remember me for OAuth
	} catch (err) {
		console.error('Google OAuth error:', err);
		res.status(400).json({
			success: false,
			message: 'Google authentication failed'
		});
	}
};
