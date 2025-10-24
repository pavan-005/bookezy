const stripe = require('stripe')(process.env.STRIPE_SECRET);
const { customAlphabet } = require('nanoid');

/**
 * Stripe Service
 * Handles all Stripe-related operations for the cinema booking system
 */

class StripeService {
    constructor() {
        this.stripe = stripe;
        this.nanoid9 = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 9);
    }

    /**
     * Generate a unique booking ID
     * Format: BK{timestamp}{9-char-random-id}
     */
    generateBookingId() {
        return `BK${Date.now()}${this.nanoid9()}`;
    }

    /**
     * Create a Stripe checkout session for movie ticket booking
     */
    async createCheckoutSession({
        products,
        showtimeId,
        seats,
        userEmail,
        userId,
        successUrl,
        cancelUrl
    }) {
        try {
            // Fetch showtime details (this would need to be passed or fetched here)
            // For now, we'll keep the logic simple and pass the required data

            // Generate booking ID
            const tempBookingId = this.generateBookingId();

            // Create line items
            const lineItems = products.map((product) => ({
                price_data: {
                    currency: "inr",
                    product_data: {
                        name: product.name,
                        description: product.description || 'Movie Ticket'
                    },
                    unit_amount: Math.round(product.price * 100),
                },
                quantity: product.quantity
            }));

            // Create session
            const session = await this.stripe.checkout.sessions.create({
                payment_method_types: ["card"],
                line_items: lineItems,
                mode: "payment",
                customer_email: userEmail,
                success_url: successUrl,
                cancel_url: cancelUrl,
                metadata: {
                    showtimeId: showtimeId,
                    userId: userId.toString(),
                    seats: JSON.stringify(seats),
                    tempBookingId: tempBookingId
                },
                custom_text: {
                    submit: {
                        message: "USE TEST CARD: 4242 4242 4242 4242 | EXP: 12/34 | CVV: 123"
                    }
                },
                ui_mode: "hosted" // Ensure hosted mode for redirect flow
            });

            return {
                sessionId: session.id,
                clientSecret: session.client_secret,
                url: session.url,
                tempBookingId: tempBookingId
            };
        } catch (error) {
            console.error('Error creating Stripe checkout session:', error);
            throw new Error('Failed to create checkout session');
        }
    }

    /**
     * Retrieve Stripe session details
     */
    async getSessionDetails(sessionId) {
        try {
            const session = await this.stripe.checkout.sessions.retrieve(sessionId);

            return {
                sessionId: session.id,
                paymentIntentId: session.payment_intent,
                paymentStatus: session.payment_status,
                amount: session.amount_total,
                currency: session.currency,
                metadata: session.metadata
            };
        } catch (error) {
            console.error('Error retrieving Stripe session:', error);
            throw new Error('Failed to retrieve session details');
        }
    }

    /**
     * Verify webhook signature (if implementing webhooks)
     */
    constructEvent(payload, signature, webhookSecret) {
        return this.stripe.webhooks.constructEvent(payload, signature, webhookSecret);
    }
}

module.exports = new StripeService();
