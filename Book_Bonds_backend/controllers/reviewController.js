import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Request from '../models/Request.js';
import User from '../models/User.js';

export const createReview = async (req, res, next) => {
  try {
    const { requestId, rating, comment } = req.body || {};

    if (!requestId || !mongoose.isValidObjectId(requestId)) {
      return res.status(400).json({ message: 'A valid request ID is required.' });
    }

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be a whole number from 1 to 5.' });
    }

    const request = await Request.findById(requestId);
    if (!request) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    if (request.status !== 'completed') {
      return res.status(400).json({ message: 'You can only rate completed exchanges.' });
    }

    const isOwner = String(request.owner) === String(req.userId);
    const isRequester = String(request.requester) === String(req.userId);
    if (!isOwner && !isRequester) {
      return res.status(403).json({ message: 'You are not part of this exchange.' });
    }

    const existing = await Review.findOne({ request: request._id, reviewer: req.userId });
    if (existing) {
      return res.status(409).json({ message: 'You have already rated this exchange.' });
    }

    const revieweeId = isOwner ? request.requester : request.owner;
    const cleanComment = typeof comment === 'string' ? comment.trim().slice(0, 400) : '';

    const review = await Review.create({
      request: request._id,
      reviewer: req.userId,
      reviewee: revieweeId,
      rating: numericRating,
      comment: cleanComment,
    });

    // Recompute reviewee's aggregate rating
    const stats = await Review.aggregate([
      { $match: { reviewee: new mongoose.Types.ObjectId(String(revieweeId)) } },
      {
        $group: {
          _id: '$reviewee',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    const ratingAvg = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
    const ratingCount = stats[0] ? stats[0].count : 0;

    await User.findByIdAndUpdate(revieweeId, {
      $set: { ratingAvg, ratingCount },
    });

    await review.populate('reviewer', 'name department');

    return res.status(201).json({
      message: 'Thanks for sharing your rating!',
      review,
    });
  } catch (err) {
    return next(err);
  }
};

export const getUserReviews = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).json({ message: 'Invalid user ID.' });
    }

    const [user, reviews] = await Promise.all([
      User.findById(userId).select('ratingAvg ratingCount'),
      Review.find({ reviewee: userId })
        .sort({ createdAt: -1 })
        .populate('reviewer', 'name department')
        .populate({
          path: 'request',
          select: 'requestType book',
          populate: { path: 'book', select: 'title' },
        }),
    ]);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.status(200).json({
      ratingAvg: user.ratingAvg || 0,
      ratingCount: user.ratingCount || 0,
      reviews,
    });
  } catch (err) {
    return next(err);
  }
};

export const getMyGivenReviewRequestIds = async (req, res, next) => {
  try {
    const reviews = await Review.find({ reviewer: req.userId }).select('request');
    return res.status(200).json({
      requestIds: reviews.map((item) => String(item.request)),
    });
  } catch (err) {
    return next(err);
  }
};
