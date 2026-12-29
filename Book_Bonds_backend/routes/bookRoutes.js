import express from 'express';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';
import { uploadBookImages } from '../middleware/uploadMiddleware.js';
import {
  getBookMeta,
  getBooks,
  getMyBooks,
  getBookById,
  createBook,
  updateBook,
  updateBookStatus,
  deleteBook,
} from '../controllers/bookController.js';

const router = express.Router();

// Static routes before :id
router.get('/meta', getBookMeta);
router.get('/mine', authenticate, getMyBooks);

// Listing & detail
router.get('/', optionalAuth, getBooks);
router.get('/:id', optionalAuth, getBookById);

// Mutations (owner-protected)
router.post('/', authenticate, uploadBookImages, createBook);
router.put('/:id', authenticate, uploadBookImages, updateBook);
router.patch('/:id/status', authenticate, updateBookStatus);
router.delete('/:id', authenticate, deleteBook);

export default router;
