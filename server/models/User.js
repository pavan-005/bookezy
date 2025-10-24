const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [50, 'Name must be less than 50 characters'],
    match: [/^[a-zA-Z]+(?:\s[a-zA-Z]+)*$/, 'Name can only contain letters and single spaces between words']
  },
  email: {
    type: String,
    required: true,
    unique: true,
    match: [/^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/, 'Please add a valid email']
  },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  password: { 
    type: String, 
    required: function() {
      // Password is required only if not using Google OAuth
      return !this.googleId;
    }, 
    minlength: [8, 'Password must be at least 8 characters long'],
    maxlength: [128, 'Password must be less than 128 characters'],
    select: false 
  },
  // Google OAuth fields
  googleId: { 
    type: String, 
    sparse: true, // Allows null values but ensures uniqueness when present
    unique: true 
  },
  picture: { type: String }, // Google profile picture URL
  verified: { type: Boolean, default: false }, // Google accounts are pre-verified
  refreshToken: { type: String }, // JWT refresh token
  refreshTokenExpires: { type: Date }, // Refresh token expiration
  deletedTickets: [{ type: String }], // Array of soft-deleted ticket IDs
  createdAt: { type: Date, default: Date.now }
});

// Encrypt password using bcrypt
userSchema.pre('save', async function (next) {
  // Validate name field
  if (this.name) {
    // Check for consecutive spaces
    if (/\s\s/.test(this.name)) {
      return next(new Error('Name cannot contain consecutive spaces'));
    }
    // Check for leading/trailing spaces
    if (this.name.trim() !== this.name) {
      return next(new Error('Name cannot start or end with spaces'));
    }
  }

  // Only hash password if it was modified (or new), password exists, and it's not already hashed
  if ((!this.isModified('password') || !this.password) || this.password.startsWith('$2')) return next();

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function (rememberMe = false) {
  // Session-only users get 24-hour tokens, "Stay logged in" users get shorter tokens (auto-refreshed)
  const expiration = rememberMe
    ? (process.env.JWT_EXPIRE || '15m')        // 15 minutes for "Stay logged in" (gets refreshed)
    : (process.env.JWT_EXPIRE_SESSION || '24h') // 24 hours for session-only

  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: expiration
  });
};

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  // Google OAuth users don't have passwords
  if (this.googleId && !this.password) {
    return false;
  }
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate and sign refresh token
userSchema.methods.getSignedRefreshToken = function (rememberMe = false) {
  // Use longer expiration for "Remember Me" users (1 year vs 30 days)
  const expiration = rememberMe
    ? (process.env.JWT_REFRESH_EXPIRE_REMEMBER || '365d')  // 1 year for remember me
    : (process.env.JWT_REFRESH_EXPIRE || '30d')           // 30 days for session

  return jwt.sign({ id: this._id }, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET, {
    expiresIn: expiration
  });
};

// Verify refresh token
userSchema.statics.verifyRefreshToken = function (token) {
  try {
    const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
    return decoded;
  } catch (error) {
    return null;
  }
};

module.exports = mongoose.model('User', userSchema);
