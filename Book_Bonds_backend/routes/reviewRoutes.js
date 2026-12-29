import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  createReview,
  getUserReviews,
  getMyGivenReviewRequestIds,
} from '../controllers/reviewController.js';

const router = express.Router();

router.use(authenticate);

router.get('/mine-given', getMyGivenReviewRequestIds);
router.get('/user/:userId', getUserReviews);
router.post('/', createReview);

export default router;
