import mongoose from 'mongoose';
import Book from '../models/Book.js';
import Request, { REQUEST_STATUSES } from '../models/Request.js';
import { emitToUser } from '../socket/index.js';

const LISTING_TO_REQUEST_TYPE = {
  sell: 'buy',
  exchange: 'exchange',
  donate: 'claim',
};

const POPULATE_BOOK_FIELDS = 'title author category condition listingType price images status department';

const sanitizePartyContact = (requestObj, partyKey) => {
  const showContact = ['accepted', 'completed'].includes(requestObj.status);
  if (!showContact && requestObj[partyKey]) {
    const { name, department, year, _id } = requestObj[partyKey];
    requestObj[partyKey] = { _id, name, department, year };
  }
  return requestObj;
};

export const createRequest = async (req, res, next) => {
  try {
    const { bookId, offeredBookId, offeredPrice, message } = req.body || {};

    if (!bookId || !mongoose.isValidObjectId(bookId)) {
      return res.status(400).json({ message: 'A valid book ID is required.' });
    }

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: 'Book listing not found.' });
    }

    if (book.status !== 'available') {
      return res.status(400).json({ message: `This book is currently ${book.status} and cannot be requested.` });
    }

    if (String(book.owner) === String(req.userId)) {
      return res.status(400).json({ message: 'You cannot send a request for your own listing.' });
    }

    const duplicate = await Request.findOne({
      book: book._id,
      requester: req.userId,
      status: { $in: ['pending', 'accepted'] },
    });
    if (duplicate) {
      return res.status(409).json({
        message: 'You already have an active request for this book.',
      });
    }

    const requestType = LISTING_TO_REQUEST_TYPE[book.listingType] || 'buy';

    let finalOfferedBook = null;
    let finalOfferedPrice = null;

    if (requestType === 'exchange' && offeredBookId) {
      if (!mongoose.isValidObjectId(offeredBookId)) {
        return res.status(400).json({ message: 'Invalid offered book ID.' });
      }
      if (String(offeredBookId) === String(book._id)) {
        return res.status(400).json({ message: 'You cannot offer the same book.' });
      }

      const offered = await Book.findById(offeredBookId);
      if (!offered) {
        return res.status(404).json({ message: 'Offered book not found.' });
      }
      if (String(offered.owner) !== String(req.userId)) {
        return res.status(403).json({ message: 'You can only offer your own listed books.' });
      }
      if (offered.status !== 'available') {
        return res.status(400).json({ message: 'Your offered book must be available.' });
      }
      finalOfferedBook = offered._id;
    }

    if (requestType === 'buy') {
      if (offeredPrice !== undefined && offeredPrice !== '' && offeredPrice !== null) {
        const numeric = Number(offeredPrice);
        if (Number.isNaN(numeric) || numeric <= 0) {
          return res.status(400).json({ message: 'Please enter a valid offer price.' });
        }
        finalOfferedPrice = Math.round(numeric * 100) / 100;
      } else {
        finalOfferedPrice = book.price;
      }
    }

    const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 500) : '';

    const newRequest = await Request.create({
      book: book._id,
      owner: book.owner,
      requester: req.userId,
      requestType,
      offeredBook: finalOfferedBook,
      offeredPrice: finalOfferedPrice,
      message: cleanMessage,
    });

    await newRequest.populate([
      { path: 'book', select: POPULATE_BOOK_FIELDS },
      { path: 'offeredBook', select: POPULATE_BOOK_FIELDS },
      { path: 'owner', select: 'name department year' },
      { path: 'requester', select: 'name department year' },
    ]);

    emitToUser(book.owner, 'notification:request', {
      type: 'new',
      requestId: String(newRequest._id),
      bookTitle: newRequest.book?.title || 'your book',
      actorName: newRequest.requester?.name || 'A reader',
    });

    return res.status(201).json({
      message: 'Request sent to the book owner!',
      request: newRequest,
    });
  } catch (err) {
    return next(err);
  }
};

export const getReceivedRequests = async (req, res, next) => {
  try {
    const filter = { owner: req.userId };
    if (req.query.status && REQUEST_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const docs = await Request.find(filter)
      .sort({ createdAt: -1 })
      .populate('book', POPULATE_BOOK_FIELDS)
      .populate('offeredBook', POPULATE_BOOK_FIELDS)
      .populate('requester', 'name department year email contact');

    const requests = docs.map((doc) => sanitizePartyContact(doc.toObject(), 'requester'));
    return res.status(200).json({ requests });
  } catch (err) {
    return next(err);
  }
};

export const getSentRequests = async (req, res, next) => {
  try {
    const filter = { requester: req.userId };
    if (req.query.status && REQUEST_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const docs = await Request.find(filter)
      .sort({ createdAt: -1 })
      .populate('book', POPULATE_BOOK_FIELDS)
      .populate('offeredBook', POPULATE_BOOK_FIELDS)
      .populate('owner', 'name department year email contact');

    const requests = docs.map((doc) => sanitizePartyContact(doc.toObject(), 'owner'));
    return res.status(200).json({ requests });
  } catch (err) {
    return next(err);
  }
};

export const getRequestSummary = async (req, res, next) => {
  try {
    const [pendingReceived, pendingSent, acceptedCount] = await Promise.all([
      Request.countDocuments({ owner: req.userId, status: 'pending' }),
      Request.countDocuments({ requester: req.userId, status: 'pending' }),
      Request.countDocuments({
        $or: [{ owner: req.userId }, { requester: req.userId }],
        status: 'accepted',
      }),
    ]);

    return res.status(200).json({
      pendingReceived,
      pendingSent,
      acceptedCount,
    });
  } catch (err) {
    return next(err);
  }
};

export const getMyRequestForBook = async (req, res, next) => {
  try {
    const { bookId } = req.params;
    if (!mongoose.isValidObjectId(bookId)) {
      return res.status(400).json({ message: 'Invalid book ID.' });
    }

    const request = await Request.findOne({
      book: bookId,
      requester: req.userId,
    })
      .sort({ createdAt: -1 })
      .populate('offeredBook', POPULATE_BOOK_FIELDS);

    return res.status(200).json({ request });
  } catch (err) {
    return next(err);
  }
};

export const updateRequestStatus = async (req, res, next) => {
  try {
    const { status: nextStatus, responseNote } = req.body || {};

    if (!REQUEST_STATUSES.includes(nextStatus) || nextStatus === 'pending') {
      return res.status(400).json({ message: 'Invalid target request status.' });
    }

    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    const isOwner = String(request.owner) === String(req.userId);
    const isRequester = String(request.requester) === String(req.userId);

    if (!isOwner && !isRequester) {
      return res.status(403).json({ message: 'You are not allowed to update this request.' });
    }

    const allowedOwnerTransitions = {
      pending: ['accepted', 'rejected'],
      accepted: ['completed', 'cancelled'],
    };
    const allowedRequesterTransitions = {
      pending: ['cancelled'],
      accepted: ['cancelled'],
    };

    const allowed = isOwner
      ? allowedOwnerTransitions[request.status] || []
      : allowedRequesterTransitions[request.status] || [];

    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({
        message: `Cannot change a ${request.status} request to ${nextStatus}.`,
      });
    }

    const book = await Book.findById(request.book);
    const offeredBook = request.offeredBook ? await Book.findById(request.offeredBook) : null;

    if (nextStatus === 'accepted') {
      if (!book || book.status !== 'available') {
        return res.status(400).json({ message: 'This book is no longer available to accept.' });
      }
      if (offeredBook && offeredBook.status !== 'available') {
        return res.status(400).json({
          message: 'The offered swap book is no longer available.',
        });
      }

      book.status = 'reserved';
      await book.save();

      if (offeredBook) {
        offeredBook.status = 'reserved';
        await offeredBook.save();
      }

      // Auto-decline competing pending requests for the same book
      await Request.updateMany(
        {
          book: book._id,
          _id: { $ne: request._id },
          status: 'pending',
        },
        {
          $set: {
            status: 'rejected',
            responseNote: 'This book was reserved for another reader.',
          },
        }
      );
    } else if (nextStatus === 'completed') {
      if (book) {
        book.status = request.requestType === 'buy' ? 'sold' : 'exchanged';
        await book.save();
      }
      if (offeredBook) {
        offeredBook.status = 'exchanged';
        await offeredBook.save();
      }
    } else if (nextStatus === 'cancelled' && request.status === 'accepted') {
      if (book && book.status === 'reserved') {
        book.status = 'available';
        await book.save();
      }
      if (offeredBook && offeredBook.status === 'reserved') {
        offeredBook.status = 'available';
        await offeredBook.save();
      }
    }

    request.status = nextStatus;
    if (isOwner && typeof responseNote === 'string' && responseNote.trim()) {
      request.responseNote = responseNote.trim().slice(0, 300);
    }
    await request.save();

    await request.populate([
      { path: 'book', select: POPULATE_BOOK_FIELDS },
      { path: 'offeredBook', select: POPULATE_BOOK_FIELDS },
      { path: 'owner', select: 'name department year email contact' },
      { path: 'requester', select: 'name department year email contact' },
    ]);

    const obj = request.toObject();
    sanitizePartyContact(obj, isOwner ? 'requester' : 'owner');

    const notifyTarget = isOwner ? request.requester : request.owner;
    emitToUser(notifyTarget, 'notification:request', {
      type: nextStatus,
      requestId: String(request._id),
      bookTitle: obj.book?.title || 'a book',
      status: nextStatus,
    });

    const statusMessages = {
      accepted: 'Request accepted! The book is now reserved and contact details are unlocked.',
      rejected: 'Request declined.',
      completed: 'Exchange marked as completed!',
      cancelled: 'Request cancelled.',
    };

    return res.status(200).json({
      message: statusMessages[nextStatus] || 'Request updated.',
      request: obj,
    });
  } catch (err) {
    return next(err);
  }
};
