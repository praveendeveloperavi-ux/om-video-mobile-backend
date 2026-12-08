const jwt = require('jsonwebtoken');
const { User, SUPPORTED_LANGUAGES } = require('../models/User');
const { AppError } = require('../middleware/errorMiddleware');
const otpService = require('../services/otpService');

const signAuthToken = (user) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new AppError('JWT_SECRET is not configured on the server', 500, 'SERVER_CONFIG_ERROR');
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    jwtSecret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

/**
 * POST /api/auth/send-otp
 * Validates mobile number and dispatches an OTP via the configured OTP service.
 */
const sendOtp = async (req, res, next) => {
  try {
    const { phone, countryCode = '+91' } = req.body || {};
    const result = await otpService.issueOtp({ phone, countryCode, isResend: false });

    return res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      expiresInSeconds: result.expiresInSeconds,
      resendCooldownSeconds: result.resendCooldownSeconds,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/resend-otp
 * Re-issues an OTP respecting cooldown and window throttling limits.
 */
const resendOtp = async (req, res, next) => {
  try {
    const { phone, countryCode = '+91' } = req.body || {};
    const result = await otpService.issueOtp({ phone, countryCode, isResend: true });

    return res.status(200).json({
      success: true,
      message: 'OTP resent successfully',
      expiresInSeconds: result.expiresInSeconds,
      resendCooldownSeconds: result.resendCooldownSeconds,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/verify-otp
 * Verifies the 6-digit OTP, creates or updates the User account, and issues a JWT.
 */
const verifyOtp = async (req, res, next) => {
  try {
    const { phone, countryCode = '+91', otp, preferredLanguage } = req.body || {};

    const normalized = await otpService.verifyOtpCode({ phone, countryCode, otp });

    const requestedLang = SUPPORTED_LANGUAGES.includes(preferredLanguage)
      ? preferredLanguage
      : undefined;

    let user = await User.findOne({
      $or: [
        { phone: normalized.phone, countryCode: normalized.countryCode },
        { phone: normalized.phone },
        { mobile: normalized.phone },
      ],
    });

    if (!user) {
      user = await User.create({
        phone: normalized.phone,
        countryCode: normalized.countryCode,
        role: 'User',
        preferredLanguage: requestedLang || 'en',
        isVerified: true,
        isActive: true,
      });
    } else {
      if (!user.isActive) {
        return next(new AppError('This account has been deactivated', 403, 'ACCOUNT_INACTIVE'));
      }

      if (!user.phone) user.phone = normalized.phone;
      if (!user.countryCode) user.countryCode = normalized.countryCode;
      if (!['User', 'Priest', 'Admin', 'SuperAdmin'].includes(user.role)) user.role = 'User';
      if (!SUPPORTED_LANGUAGES.includes(user.preferredLanguage)) {
        user.preferredLanguage = requestedLang || 'en';
      }
      user.isVerified = true;
      if (requestedLang) {
        user.preferredLanguage = requestedLang;
      }
      await user.save();
    }

    const token = signAuthToken(user);

    return res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
      token,
      user: user.toAuthJSON(),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user.toAuthJSON(),
  });
};

/**
 * POST /api/auth/logout
 * Revokes previously issued tokens for the user by incrementing tokenVersion.
 */
const logout = async (req, res, next) => {
  try {
    req.user.tokenVersion += 1;
    await req.user.save();

    return res.status(200).json({
      success: true,
      message: 'Logged out successfully',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  sendOtp,
  resendOtp,
  verifyOtp,
  getMe,
  logout,
};
