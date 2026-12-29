import mongoose from 'mongoose';
import Conversation, { buildParticipantKey } from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import Book from '../models/Book.js';
import { emitToUser, getIO, isUserOnline } from '../socket/index.js';

const formatConversation = (doc, currentUserId) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const otherUser = (obj.participants || []).find(
    (p) => String(p._id || p) !== String(currentUserId)
  );

  let unreadCount = 0;
  if (obj.unreadCounts instanceof Map) {
    unreadCount = obj.unreadCounts.get(String(currentUserId)) || 0;
  } else if (obj.unreadCounts && typeof obj.unreadCounts === 'object') {
    unreadCount = obj.unreadCounts[String(currentUserId)] || 0;
  }

  return {
    _id: obj._id,
    otherUser: otherUser || null,
    book: obj.book || null,
    lastMessageText: obj.lastMessageText || '',
    lastMessageAt: obj.lastMessageAt,
    lastSender: obj.lastSender || null,
    unreadCount,
    isOnline: otherUser ? isUserOnline(otherUser._id || otherUser) : false,
    createdAt: obj.createdAt,
  };
};

export const startOrGetConversation = async (req, res, next) => {
  try {
    const { recipientId, bookId } = req.body || {};

    if (!recipientId || !mongoose.isValidObjectId(recipientId)) {
      return res.status(400).json({ message: 'A valid recipient ID is required.' });
    }

    if (String(recipientId) === String(req.userId)) {
      return res.status(400).json({ message: 'You cannot start a conversation with yourself.' });
    }

    const recipient = await User.findById(recipientId).select('name department year');
    if (!recipient) {
      return res.status(404).json({ message: 'Recipient user not found.' });
    }

    let validBookId = null;
    if (bookId) {
      if (!mongoose.isValidObjectId(bookId)) {
        return res.status(400).json({ message: 'Invalid book ID.' });
      }
      const bookExists = await Book.exists({ _id: bookId });
      if (bookExists) {
        validBookId = bookId;
      }
    }

    const participantKey = buildParticipantKey(req.userId, recipientId, validBookId);
    let conversation = await Conversation.findOne({ participantKey })
      .populate('participants', 'name department year')
      .populate('book', 'title author images listingType price status');

    if (!conversation) {
      const sortedParticipants = [String(req.userId), String(recipientId)].sort();
      conversation = await Conversation.create({
        participants: sortedParticipants,
        participantKey,
        book: validBookId,
        lastMessageAt: new Date(),
        unreadCounts: new Map([
          [sortedParticipants[0], 0],
          [sortedParticipants[1], 0],
        ]),
      });
      await conversation.populate([
        { path: 'participants', select: 'name department year' },
        { path: 'book', select: 'title author images listingType price status' },
      ]);
    }

    return res.status(200).json({
      conversation: formatConversation(conversation, req.userId),
    });
  } catch (err) {
    return next(err);
  }
};

export const getConversations = async (req, res, next) => {
  try {
    const docs = await Conversation.find({ participants: req.userId })
      .sort({ lastMessageAt: -1 })
      .populate('participants', 'name department year')
      .populate('book', 'title author images listingType price status');

    const conversations = docs.map((doc) => formatConversation(doc, req.userId));
    return res.status(200).json({ conversations });
  } catch (err) {
    return next(err);
  }
};

export const getUnreadCount = async (req, res, next) => {
  try {
    const docs = await Conversation.find({ participants: req.userId }).select('unreadCounts');
    let totalUnread = 0;
    for (const doc of docs) {
      totalUnread += doc.unreadCounts?.get(String(req.userId)) || 0;
    }
    return res.status(200).json({ unreadMessages: totalUnread });
  } catch (err) {
    return next(err);
  }
};

export const getMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid conversation ID.' });
    }

    const conversation = await Conversation.findById(id)
      .populate('participants', 'name department year')
      .populate('book', 'title author images listingType price status');

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    const isParticipant = conversation.participants.some(
      (p) => String(p._id) === String(req.userId)
    );
    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to view this conversation.' });
    }

    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 60));
    const messageFilter = { conversation: conversation._id };
    if (req.query.before) {
      const beforeDate = new Date(req.query.before);
      if (!Number.isNaN(beforeDate.getTime())) {
        messageFilter.createdAt = { $lt: beforeDate };
      }
    }

    const messages = await Message.find(messageFilter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('sender', 'name department');

    // Mark incoming messages as read
    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.userId },
        readBy: { $ne: req.userId },
      },
      { $addToSet: { readBy: req.userId } }
    );

    if ((conversation.unreadCounts?.get(String(req.userId)) || 0) > 0) {
      conversation.unreadCounts.set(String(req.userId), 0);
      await conversation.save();
    }

    return res.status(200).json({
      conversation: formatConversation(conversation, req.userId),
      messages: messages.reverse(),
    });
  } catch (err) {
    return next(err);
  }
};

export const sendMessageRest = async (req, res, next) => {
  try {
    const { id } = req.params;
    const cleanText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid conversation ID.' });
    }
    if (!cleanText) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }
    if (cleanText.length > 2000) {
      return res.status(400).json({ message: 'Message must be at most 2000 characters.' });
    }

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    const isParticipant = conversation.participants.some(
      (p) => String(p) === String(req.userId)
    );
    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to message in this conversation.' });
    }

    const recipientId = conversation.participants.find(
      (p) => String(p) !== String(req.userId)
    );

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.userId,
      text: cleanText,
      readBy: [req.userId],
    });
    await message.populate('sender', 'name department');

    const nextUnread = (conversation.unreadCounts?.get(String(recipientId)) || 0) + 1;
    conversation.lastMessageText = cleanText;
    conversation.lastMessageAt = message.createdAt;
    conversation.lastSender = req.userId;
    conversation.unreadCounts.set(String(recipientId), nextUnread);
    await conversation.save();

    const serialized = message.toObject();
    const io = getIO();
    if (io) {
      io.to(`conv:${conversation._id}`).emit('message:new', serialized);
      const senderDoc = await User.findById(req.userId).select('name');
      emitToUser(recipientId, 'conversation:updated', {
        conversationId: String(conversation._id),
        lastMessageText: cleanText,
        lastMessageAt: message.createdAt,
        lastSender: req.userId,
        unreadCount: nextUnread,
      });
      emitToUser(recipientId, 'notification:new', {
        conversationId: String(conversation._id),
        senderName: senderDoc?.name || 'Reader',
        preview: cleanText.slice(0, 80),
      });
    }

    return res.status(201).json({ message: serialized });
  } catch (err) {
    return next(err);
  }
};

export const markConversationRead = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid conversation ID.' });
    }

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }

    if (!conversation.participants.some((p) => String(p) === String(req.userId))) {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    await Message.updateMany(
      {
        conversation: conversation._id,
        sender: { $ne: req.userId },
        readBy: { $ne: req.userId },
      },
      { $addToSet: { readBy: req.userId } }
    );

    conversation.unreadCounts.set(String(req.userId), 0);
    await conversation.save();

    const io = getIO();
    if (io) {
      io.to(`conv:${conversation._id}`).emit('conversation:read', {
        conversationId: String(conversation._id),
        userId: String(req.userId),
      });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return next(err);
  }
};
