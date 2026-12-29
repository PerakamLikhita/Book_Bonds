import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import Book from '../models/Book.js';
import { validateProfileUpdateInput } from '../utils/validators.js';

export const getHome = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      message: `Welcome back, ${user.name}!`,
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

export const getMyProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({ user: user.toPublicJSON() });
  } catch (err) {
    return next(err);
  }
};

export const updateMyProfile = async (req, res, next) => {
  try {
    const { isValid, errors, updates } = validateProfileUpdateInput(req.body);
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ message: firstError, errors });
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid profile fields provided to update.' });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      message: 'Profile updated successfully.',
      user: user.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
      return res.status(400).json({ message: 'Current password is required.' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: 'New password must be different from your current password.' });
    }

    const user = await User.findById(req.userId).select('+password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.status(200).json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
};

export const getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).populate({
      path: 'wishlist',
      populate: { path: 'owner', select: 'name department year' },
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const books = (user.wishlist || []).filter(Boolean);
    return res.status(200).json({ books });
  } catch (err) {
    return next(err);
  }
};

export const toggleWishlist = async (req, res, next) => {
  try {
    const { bookId } = req.params;
    if (!mongoose.isValidObjectId(bookId)) {
      return res.status(400).json({ message: 'Invalid book ID.' });
    }

    const bookExists = await Book.exists({ _id: bookId });
    if (!bookExists) {
      return res.status(404).json({ message: 'Book listing not found.' });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const idx = (user.wishlist || []).findIndex((id) => String(id) === String(bookId));
    let saved;
    if (idx >= 0) {
      user.wishlist.splice(idx, 1);
      saved = false;
    } else {
      user.wishlist.push(bookId);
      saved = true;
    }

    await user.save();

    return res.status(200).json({
      saved,
      wishlist: user.wishlist.map((id) => String(id)),
      message: saved ? 'Saved to your wishlist.' : 'Removed from your wishlist.',
    });
  } catch (err) {
    return next(err);
  }
};
