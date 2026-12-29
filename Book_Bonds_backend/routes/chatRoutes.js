import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  startOrGetConversation,
  getConversations,
  getUnreadCount,
  getMessages,
  sendMessageRest,
  markConversationRead,
} from '../controllers/chatController.js';

const router = express.Router();

router.use(authenticate);

router.get('/unread-count', getUnreadCount);
router.get('/conversations', getConversations);
router.post('/conversations', startOrGetConversation);
router.get('/conversations/:id/messages', getMessages);
router.post('/conversations/:id/messages', sendMessageRest);
router.patch('/conversations/:id/read', markConversationRead);

export default router;
