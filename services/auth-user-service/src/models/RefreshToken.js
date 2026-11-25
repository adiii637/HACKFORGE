import mongoose from 'mongoose';

const { Schema, model } = mongoose;

/**
 * RefreshToken Schema
 * Represents an active or rotated refresh session for a user.
 * Stores only a one-way cryptographic SHA-256 hash of the refresh token string.
 * The raw plaintext token is delivered exclusively via an HttpOnly cookie to the client.
 */
const refreshTokenSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required for refresh token session'],
      index: true,
    },
    tokenHash: {
      type: String,
      required: [true, 'Token hash is required'],
      unique: true,
      index: true,
    },
    tokenFamily: {
      type: String,
      required: [true, 'Token family is required for rotation and theft detection'],
      index: true,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Token expiration timestamp is required'],
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    replacedByTokenHash: {
      type: String,
      default: null,
    },
    createdByIp: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// MongoDB TTL Index: automatically purge expired tokens from database
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Compound index for fast active session lookup
refreshTokenSchema.index({ tokenFamily: 1, revokedAt: 1 });

/**
 * Check if token session is currently expired
 */
refreshTokenSchema.methods.isExpired = function () {
  return Date.now() >= this.expiresAt.getTime();
};

/**
 * Check if token session has been explicitly revoked
 */
refreshTokenSchema.methods.isRevoked = function () {
  return this.revokedAt !== null;
};

/**
 * Check if token session is currently active (not expired and not revoked)
 */
refreshTokenSchema.methods.isActive = function () {
  return !this.isRevoked() && !this.isExpired();
};

const RefreshToken = model('RefreshToken', refreshTokenSchema);

export default RefreshToken;
