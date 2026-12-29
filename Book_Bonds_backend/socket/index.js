import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

let ioInstance = null;
const onlineSockets = new Map(); // userId -> Set<socketId>

const addOnlineSocket = (userId, socketId) => {
  const key = String(userId);
  if (!onlineSockets.has(key)) {
    onlineSockets.set(key, new Set());
  }
  const set = onlineSockets.get(key);
  const wasOffline = set.size === 0;
  set.add(socketId);
  return wasOffline;
};

const removeOnlineSocket = (userId, socketId) => {
  const key = String(userId);
  const set = onlineSockets.get(key);
  if (!set) return false;
  set.delete(socketId);
  if (set.size === 0) {
    onlineSockets.delete(key);
    return true;
  }
  return false;
};

export const isUserOnline = (userId) => {
  const set = onlineSockets.get(String(userId));
  return Boolean(set && set.size > 0);
};

export const getOnlineUserIds = () => Array.from(onlineSockets.keys());

export const getIO = () => ioInstance;

export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
};

export const initSocket = (httpServer, allowedOrigins = []) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Origin not allowed by Socket.IO CORS'));
      },
      credentials: true,
    },
  });

  // Authenticate every socket handshake with JWT
  io.use((socket, next) => {
    const authHeader = socket.handshake.headers?.authorization;
    const token =
      socket.handshake.auth?.token ||
      (authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

    if (!token) {
      return next(new Error('Authentication token required'));
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return next(new Error('Server JWT secret missing'));
    }

    try {
      const decoded = jwt.verify(token, secret);
      socket.userId = String(decoded.userId);
      return next();
    } catch {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', async (socket) => {
    const { userId } = socket;
    socket.join(`user:${userId}`);

    const cameOnline = addOnlineSocket(userId, socket.id);
    socket.emit('presence:list', { onlineUsers: getOnlineUserIds() });
    if (cameOnline) {
      socket.broadcast.emit('user:online', { userId });
    }

    socket.on('conversation:join', async (conversationId, ack) => {
      try {
        if (!mongoose.isValidObjectId(conversationId)) {
          return ack?.({ ok: false, error: 'Invalid conversation ID' });
        }
        const conversation = await Conversation.findById(conversationId).select('participants');
        if (
          !conversation ||
          !conversation.participants.some((id) => String(id) === userId)
        ) {
          return ack?.({ ok: false, error: 'Not authorized for this conversation' });
        }
        socket.join(`conv:${conversationId}`);
        return ack?.({ ok: true });
      } catch {
        return ack?.({ ok: false, error: 'Could not join conversation' });
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      if (conversationId) {
        socket.leave(`conv:${conversationId}`);
      }
    });

    socket.on('typing:start', ({ conversationId } = {}) => {
      if (!conversationId) return;
      socket.to(`conv:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        isTyping: true,
      });
    });

    socket.on('typing:stop', ({ conversationId } = {}) => {
      if (!conversationId) return;
      socket.to(`conv:${conversationId}`).emit('typing:update', {
        conversationId,
        userId,
        isTyping: false,
      });
    });

    socket.on('message:send', async ({ conversationId, text } = {}, ack) => {
      try {
        if (!mongoose.isValidObjectId(conversationId)) {
          return ack?.({ ok: false, error: 'Invalid conversation ID.' });
        }

        const cleanText = typeof text === 'string' ? text.trim() : '';
        if (!cleanText) {
          return ack?.({ ok: false, error: 'Message cannot be empty.' });
        }
        if (cleanText.length > 2000) {
          return ack?.({ ok: false, error: 'Message must be at most 2000 characters.' });
        }

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) {
          return ack?.({ ok: false, error: 'Conversation not found.' });
        }

        const isParticipant = conversation.participants.some((id) => String(id) === userId);
        if (!isParticipant) {
          return ack?.({ ok: false, error: 'Not authorized for this conversation.' });
        }

        const recipientId = conversation.participants.find((id) => String(id) !== userId);

        const message = await Message.create({
          conversation: conversation._id,
          sender: userId,
          text: cleanText,
          readBy: [userId],
        });

        await message.populate('sender', 'name department');

        const currentUnread = conversation.unreadCounts.get(String(recipientId)) || 0;
        conversation.lastMessageText = cleanText;
        conversation.lastMessageAt = message.createdAt;
        conversation.lastSender = userId;
        conversation.unreadCounts.set(String(recipientId), currentUnread + 1);
        await conversation.save();

        const serialized = message.toObject();
        io.to(`conv:${conversationId}`).emit('message:new', serialized);

        const senderDoc = await User.findById(userId).select('name');

        emitToUser(recipientId, 'conversation:updated', {
          conversationId: String(conversation._id),
          lastMessageText: cleanText,
          lastMessageAt: message.createdAt,
          lastSender: userId,
          unreadCount: currentUnread + 1,
        });

        emitToUser(recipientId, 'notification:new', {
          conversationId: String(conversation._id),
          senderName: senderDoc?.name || 'Reader',
          preview: cleanText.slice(0, 80),
        });

        emitToUser(userId, 'conversation:updated', {
          conversationId: String(conversation._id),
          lastMessageText: cleanText,
          lastMessageAt: message.createdAt,
          lastSender: userId,
          unreadCount: conversation.unreadCounts.get(userId) || 0,
        });

        return ack?.({ ok: true, message: serialized });
      } catch (err) {
        console.error('[Socket message:send]', err.message);
        return ack?.({ ok: false, error: 'Could not send message.' });
      }
    });

    socket.on('message:read', async ({ conversationId } = {}) => {
      try {
        if (!mongoose.isValidObjectId(conversationId)) return;
        const conversation = await Conversation.findById(conversationId);
        if (
          !conversation ||
          !conversation.participants.some((id) => String(id) === userId)
        ) {
          return;
        }

        await Message.updateMany(
          {
            conversation: conversation._id,
            sender: { $ne: userId },
            readBy: { $ne: userId },
          },
          { $addToSet: { readBy: userId } }
        );

        conversation.unreadCounts.set(userId, 0);
        await conversation.save();

        socket.to(`conv:${conversationId}`).emit('conversation:read', {
          conversationId,
          userId,
        });

        emitToUser(userId, 'conversation:updated', {
          conversationId,
          unreadCount: 0,
        });
      } catch (err) {
        console.error('[Socket message:read]', err.message);
      }
    });

    socket.on('disconnect', () => {
      const wentOffline = removeOnlineSocket(userId, socket.id);
      if (wentOffline) {
        socket.broadcast.emit('user:offline', { userId });
      }
    });
  });

  ioInstance = io;
  return io;
};
