const mongoose = require('mongoose');

const USER_ROLES = ['User', 'Priest', 'Admin', 'SuperAdmin'];
const SUPPORTED_LANGUAGES = [
  'te',
  'en',
  'hi',
  'ta',
  'kn',
  'ml',
  'mr',
  'bn',
  'gu',
  'or',
  'pa',
  'sa',
  'as',
  'ne',
  'kok',
  'mai',
  'ur',
  'ks',
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    countryCode: {
      type: String,
      required: [true, 'Country code is required'],
      trim: true,
      default: '+91',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: undefined,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'User',
    },
    preferredLanguage: {
      type: String,
      enum: SUPPORTED_LANGUAGES,
      default: 'en',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Ensure one unique account per countryCode + phone combination
userSchema.index({ phone: 1, countryCode: 1 }, { unique: true });

// Format serialized user output without exposing internal fields
userSchema.methods.toAuthJSON = function toAuthJSON() {
  return {
    id: this._id,
    name: this.name,
    phone: this.phone,
    countryCode: this.countryCode,
    email: this.email || null,
    role: this.role,
    preferredLanguage: this.preferredLanguage,
    isVerified: this.isVerified,
    isActive: this.isActive,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const User = mongoose.model('User', userSchema);

module.exports = {
  User,
  USER_ROLES,
  SUPPORTED_LANGUAGES,
};
