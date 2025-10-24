const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

/**
 * Webhook Routes
 */

// Stripe webhook endpoint (no auth required - verified via signature)
router.post('/', express.raw({ type: 'application/json' }), webhookController.handleWebhook);

// Get booking details after webhook processing
router.get('/booking/:sessionId', (req, res, next) => {
    console.log('🌐 [ROUTER] GET /booking/:sessionId called with sessionId:', req.params.sessionId);
    next();
}, webhookController.getBookingDetails);

module.exports = router;