const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.ObjectId, ref: 'User', required: true, index: true },
  showId: { type: mongoose.Schema.ObjectId, ref: 'Showtime', required: true, index: true },
  seats: [{ 
    row: { type: String, required: true }, 
    number: { type: Number, required: true } 
  }],
  bookingDate: { type: Date, default: Date.now },
  bookingId: { type: String, unique: true, required: true },  // generated in controller
  bookingCode: { type: String, unique: true, required: true },// generated in controller
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'expired', 'refunded'],
    default: 'pending',
    index: true
  },
  lockExpiry: { 
    type: Date, 
    index: true,
    // Set expiry to 5 minutes from creation for pending bookings
    default: function() {
      return this.status === 'pending' ? new Date(Date.now() + 5 * 60 * 1000) : null;
    }
  },
  payment: {
    provider: { type: String, default: 'stripe' },
    sessionId: String,
    paymentIntentId: String,
    amount: { type: Number, default: 0, required: true },
    currency: { type: String, default: 'inr' },
    status: { 
      type: String, 
      enum: ['pending', 'successful', 'failed', 'refunded'], 
      default: 'pending' 
    },
    paymentMethod: { type: String, default: 'card' },
    transactionId: String,
    paidAt: Date,
    refundedAt: Date,
    refundId: String
  },
  cancellationReason: String,
  cancelledAt: Date
}, { timestamps: true });

// Indexes for better query performance
bookingSchema.index({ userId: 1, status: 1 }); // For user bookings by status
bookingSchema.index({ showId: 1, status: 1 }); // For showtime bookings
bookingSchema.index({ createdAt: -1 }); // For sorting by date
bookingSchema.index({ status: 1, lockExpiry: 1 }); // For cleanup jobs
bookingSchema.index({ 'payment.status': 1 }); // For payment queries

// Status transition validation
bookingSchema.pre('save', function(next) {
  if (this.isModified('status')) {
    const validTransitions = {
      'pending': ['confirmed', 'expired', 'cancelled'],
      'confirmed': ['cancelled', 'refunded'],
      'cancelled': ['refunded'],
      'expired': [], // Cannot transition from expired
      'refunded': [] // Cannot transition from refunded
    };

    const previousStatus = this._original?.status;
    if (previousStatus && !validTransitions[previousStatus]?.includes(this.status)) {
      return next(new Error(`Invalid status transition from ${previousStatus} to ${this.status}`));
    }

    // Set timestamps for status changes
    if (this.status === 'cancelled') {
      this.cancelledAt = new Date();
    }
    if (this.payment.status === 'refunded') {
      this.payment.refundedAt = new Date();
    }
    if (this.status === 'confirmed') {
      this.lockExpiry = null; // Clear expiry for confirmed bookings
    }
  }

  next();
});

// Store original document for status validation
bookingSchema.post('init', function() {
  this._original = this.toObject();
});

// Virtual for checking if booking is expired
bookingSchema.virtual('isExpired').get(function() {
  if (this.status !== 'pending') return false;
  return this.lockExpiry && new Date() > this.lockExpiry;
});

// Method to check if booking can be cancelled
bookingSchema.methods.canBeCancelled = function() {
  // Can cancel if confirmed and showtime hasn't started yet
  if (this.status === 'confirmed') {
    return true; // Add additional checks like showtime date if needed
  }
  return false;
};

// Static method to find expired bookings
bookingSchema.statics.findExpired = function() {
  return this.find({
    status: 'pending',
    lockExpiry: { $lt: new Date() }
  });
};

// Static method to find bookings by user with filters
bookingSchema.statics.findByUser = function(userId, filters = {}) {
  const query = { userId, ...filters };
  return this.find(query)
    .populate({
      path: 'showId',
      populate: [
        { path: 'movie' },
        { path: 'screen' }
      ]
    })
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Booking', bookingSchema);