import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  createRequest,
  getReceivedRequests,
  getSentRequests,
  getRequestSummary,
  getMyRequestForBook,
  updateRequestStatus,
} from '../controllers/requestController.js';

const router = express.Router();

router.use(authenticate);

router.get('/summary', getRequestSummary);
router.get('/received', getReceivedRequests);
router.get('/sent', getSentRequests);
router.get('/book/:bookId', getMyRequestForBook);

router.post('/', createRequest);
router.patch('/:id/status', updateRequestStatus);

export default router;
