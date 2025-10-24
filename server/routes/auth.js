const express = require('express')
const { login, getMe, getAll, logout, deleteUser, getTickets, updateUser, getProfile, updateEmail, updateName, changePassword, softDeleteTicket, resetPassword, validateEmail, sendOTP, verifyOTP, sendRegistrationOTP, verifyRegistrationOTP, clearPendingRegistration, sendEmailUpdateOTP, verifyEmailUpdateOTP, refreshToken, googleAuth } = require('../controllers/authController')

const router = express.Router()

const { protect, authorize } = require('../middleware/auth')

router.post('/login', login)
router.post('/google', googleAuth)
router.post('/refresh-token', refreshToken)
router.post('/send-otp', sendOTP)
router.post('/verify-otp', verifyOTP)
router.post('/send-registration-otp', sendRegistrationOTP)
router.post('/verify-registration-otp', verifyRegistrationOTP)
router.post('/clear-pending-registration', clearPendingRegistration)
router.post('/send-email-update-otp', protect, sendEmailUpdateOTP)
router.post('/verify-email-update-otp', protect, verifyEmailUpdateOTP)
router.get('/logout', logout)
router.post('/validate-email', validateEmail)
router.post('/reset-password', resetPassword)
router.get('/me', protect, getMe)
router.get('/tickets', protect, getTickets)
router.put('/delete-ticket/:ticketId', protect, softDeleteTicket)
router.put('/user/:id', protect, updateUser)
router.get('/user', protect, authorize('admin'), getAll)
router.delete('/user/:id', protect, authorize('admin'), deleteUser)

// Profile routes
router.get('/profile', protect, getProfile)
router.put('/profile/email', protect, updateEmail)
router.put('/profile/name', protect, updateName)
router.put('/profile/password', protect, changePassword)

module.exports = router
