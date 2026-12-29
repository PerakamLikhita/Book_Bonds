import Book, { BOOK_CATEGORIES, BOOK_CONDITIONS, LISTING_TYPES } from '../models/Book.js';
import {
  deleteCloudinaryImage,
  isCloudinaryConfigured,
  uploadImageBuffer,
} from '../config/cloudinary.js';
import { MAX_BOOK_IMAGES } from '../middleware/uploadMiddleware.js';
import { validateBookInput, validateBookStatus } from '../utils/validators.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseRemovedPublicIds = (raw) => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.filter((item) => typeof item === 'string');
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
};

export const getBookMeta = async (req, res, next) => {
  try {
    const [departments, totalAvailable, totalExchange, totalDonate, totalSell] = await Promise.all([
      Book.distinct('department', { status: 'available' }),
      Book.countDocuments({ status: 'available' }),
      Book.countDocuments({ status: 'available', listingType: 'exchange' }),
      Book.countDocuments({ status: 'available', listingType: 'donate' }),
      Book.countDocuments({ status: 'available', listingType: 'sell' }),
    ]);

    return res.status(200).json({
      departments: departments.filter(Boolean).sort((a, b) => a.localeCompare(b)),
      categories: BOOK_CATEGORIES,
      conditions: BOOK_CONDITIONS,
      listingTypes: LISTING_TYPES,
      cloudinaryEnabled: isCloudinaryConfigured(),
      stats: {
        totalAvailable,
        totalSell,
        totalExchange,
        totalDonate,
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const getBooks = async (req, res, next) => {
  try {
    const {
      search,
      listingType,
      condition,
      category,
      department,
      status = 'available',
      minPrice,
      maxPrice,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = {};

    if (status && status !== 'all') {
      filter.status = status;
    }

    if (listingType && LISTING_TYPES.includes(listingType)) {
      filter.listingType = listingType;
    }

    if (condition && BOOK_CONDITIONS.includes(condition)) {
      filter.condition = condition;
    }

    if (category && BOOK_CATEGORIES.includes(category)) {
      filter.category = category;
    }

    if (department && typeof department === 'string' && department.trim()) {
      filter.department = new RegExp(`^${escapeRegex(department.trim())}$`, 'i');
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter = {};
      if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
        priceFilter.$gte = Math.max(0, Number(minPrice));
      }
      if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
        priceFilter.$lte = Math.max(0, Number(maxPrice));
      }
      if (Object.keys(priceFilter).length > 0) {
        filter.price = priceFilter;
      }
    }

    if (search && typeof search === 'string' && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: rx },
        { author: rx },
        { subject: rx },
        { department: rx },
        { isbn: rx },
        { description: rx },
      ];
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      price_asc: { price: 1, createdAt: -1 },
      price_desc: { price: -1, createdAt: -1 },
    };
    const sortBy = sortMap[sort] || sortMap.newest;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(48, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [books, total] = await Promise.all([
      Book.find(filter)
        .sort(sortBy)
        .skip(skip)
        .limit(limitNum)
        .populate('owner', 'name department year'),
      Book.countDocuments(filter),
    ]);

    return res.status(200).json({
      books,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    return next(err);
  }
};

export const getMyBooks = async (req, res, next) => {
  try {
    const books = await Book.find({ owner: req.userId }).sort({ createdAt: -1 });
    return res.status(200).json({ books });
  } catch (err) {
    return next(err);
  }
};

export const getBookById = async (req, res, next) => {
  try {
    const ownerFields = req.userId
      ? 'name department year bio contact email ratingAvg ratingCount createdAt'
      : 'name department year bio ratingAvg ratingCount createdAt';

    const book = await Book.findById(req.params.id).populate('owner', ownerFields);
    if (!book) {
      return res.status(404).json({ message: 'Book listing not found.' });
    }

    return res.status(200).json({ book });
  } catch (err) {
    return next(err);
  }
};

export const createBook = async (req, res, next) => {
  try {
    const { isValid, errors, sanitized } = validateBookInput(req.body, { partial: false });
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ message: firstError, errors });
    }

    const uploadedImages = [];
    const files = Array.isArray(req.files) ? req.files : [];

    if (files.length > MAX_BOOK_IMAGES) {
      return res.status(400).json({ message: `You can upload up to ${MAX_BOOK_IMAGES} images.` });
    }

    if (files.length > 0) {
      try {
        for (const file of files) {
          const uploaded = await uploadImageBuffer(file.buffer, 'bookbonds/books');
          uploadedImages.push(uploaded);
        }
      } catch (uploadErr) {
        // Clean up any partial uploads before surfacing error
        await Promise.all(uploadedImages.map((img) => deleteCloudinaryImage(img.publicId)));
        return next(uploadErr);
      }
    }

    const book = await Book.create({
      ...sanitized,
      images: uploadedImages,
      owner: req.userId,
    });

    await book.populate('owner', 'name department year contact email createdAt');

    return res.status(201).json({
      message: 'Book listed successfully!',
      book,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book listing not found.' });
    }

    if (String(book.owner) !== String(req.userId)) {
      return res.status(403).json({ message: 'You can only edit your own book listings.' });
    }

    const mergedBody = {
      ...req.body,
      listingType: req.body.listingType ?? book.listingType,
    };

    const { isValid, errors, sanitized } = validateBookInput(mergedBody, { partial: true });
    if (!isValid) {
      const firstError = Object.values(errors)[0];
      return res.status(400).json({ message: firstError, errors });
    }

    const removedPublicIds = parseRemovedPublicIds(req.body.removedPublicIds);
    const remainingImages = book.images.filter(
      (img) => !removedPublicIds.includes(img.publicId)
    );
    const imagesToDelete = book.images.filter((img) =>
      removedPublicIds.includes(img.publicId)
    );

    const files = Array.isArray(req.files) ? req.files : [];
    if (remainingImages.length + files.length > MAX_BOOK_IMAGES) {
      return res.status(400).json({
        message: `A listing can have at most ${MAX_BOOK_IMAGES} images.`,
      });
    }

    const newlyUploaded = [];
    if (files.length > 0) {
      try {
        for (const file of files) {
          const uploaded = await uploadImageBuffer(file.buffer, 'bookbonds/books');
          newlyUploaded.push(uploaded);
        }
      } catch (uploadErr) {
        await Promise.all(newlyUploaded.map((img) => deleteCloudinaryImage(img.publicId)));
        return next(uploadErr);
      }
    }

    Object.assign(book, sanitized);
    book.images = [...remainingImages, ...newlyUploaded];
    await book.save();

    if (imagesToDelete.length > 0) {
      await Promise.all(imagesToDelete.map((img) => deleteCloudinaryImage(img.publicId)));
    }

    await book.populate('owner', 'name department year contact email createdAt');

    return res.status(200).json({
      message: 'Book listing updated.',
      book,
    });
  } catch (err) {
    return next(err);
  }
};

export const updateBookStatus = async (req, res, next) => {
  try {
    const { status } = req.body || {};
    if (!validateBookStatus(status)) {
      return res.status(400).json({ message: 'Invalid book status.' });
    }

    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book listing not found.' });
    }

    if (String(book.owner) !== String(req.userId)) {
      return res.status(403).json({ message: 'You can only update your own book listings.' });
    }

    book.status = status;
    await book.save();
    await book.populate('owner', 'name department year contact email createdAt');

    return res.status(200).json({
      message: `Listing marked as ${status}.`,
      book,
    });
  } catch (err) {
    return next(err);
  }
};

export const deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book listing not found.' });
    }

    if (String(book.owner) !== String(req.userId)) {
      return res.status(403).json({ message: 'You can only delete your own book listings.' });
    }

    const publicIds = book.images.map((img) => img.publicId);
    await book.deleteOne();

    if (publicIds.length > 0) {
      await Promise.all(publicIds.map((id) => deleteCloudinaryImage(id)));
    }

    return res.status(200).json({ message: 'Book listing deleted.' });
  } catch (err) {
    return next(err);
  }
};
