import crypto from 'crypto';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { createToken } from '../services/jwt.js';
import {
  EMAIL_REGEX,
  validateRegisterInput,
  validateLoginInput,
} from '../utils/validators.js';

export const register = async (req, res, next) => {
  try {
    const { isValid, errors, sanitized } = validateRegisterInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ message: firstError, errors });
    }

    const existingEmail = await User.findOne({ email: sanitized.email });
    if (existingEmail) {
      return res.status(409).json({
        message: 'An account with this email already exists.',
        errors: { email: 'Email is already registered.' },
      });
    }

    const existingId = await User.findOne({ id: sanitized.id });
    if (existingId) {
      return res.status(409).json({
        message: 'An account with this Member/Student ID already exists.',
        errors: { id: 'ID is already registered.' },
      });
    }

    const hashedPassword = await bcrypt.hash(sanitized.password, 10);

    const newUser = await User.create({
      ...sanitized,
      password: hashedPassword,
    });

    const token = createToken(newUser._id);

    return res.status(201).json({
      message: 'Account created successfully! Welcome to BookBonds.',
      token,
      user: newUser.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { isValid, errors, sanitized } = validateLoginInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ message: firstError, errors });
    }

    const user = await User.findOne({ email: sanitized.email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const valid = await bcrypt.compare(sanitized.password, user.password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = createToken(user._id);

    return res.status(200).json({
      message: 'Welcome back!',
      token,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

export const forgotPassword = async (req, res, next) => {
  try {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({ message: 'Email must be a valid @rguktong.ac.in address.' });
    }

    const user = await User.findOne({ email: rawEmail });
    const genericMsg =
      'If an account exists with that email, a password reset link has been generated.';

    if (!user) {
      return res.status(200).json({ message: genericMsg });
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
    await user.save();

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
    const resetUrl = `${clientUrl}/reset-password/${rawToken}`;

    if (process.env.NODE_ENV !== 'production') {
      return res.status(200).json({
        message: 'Reset link ready (valid for 15 minutes).',
        devResetUrl: resetUrl,
        devToken: rawToken,
      });
    }

    // Production hook: plug in Nodemailer / Resend here to email resetUrl
    console.info(`[Password Reset] Reset requested for ${rawEmail}`);
    return res.status(200).json({ message: genericMsg });
  } catch (err) {
    return next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body || {};

    if (!token || typeof token !== 'string') {
      return res.status(400).json({ message: 'Reset token is required.' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({
      message: 'Your password has been reset. You can now sign in.',
    });
  } catch (err) {
    return next(err);
  }
};
