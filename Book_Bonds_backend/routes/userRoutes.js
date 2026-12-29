import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  getHome,
  getMyProfile,
  updateMyProfile,
  changePassword,
  getWishlist,
  toggleWishlist,
} from '../controllers/userController.js';

const router = express.Router();

router.use(authenticate);

router.get('/home', getHome);
router.get('/me', getMyProfile);
router.put('/me', updateMyProfile);
router.put('/change-password', changePassword);
router.get('/wishlist', getWishlist);
router.post('/wishlist/:bookId', toggleWishlist);

export default router;
