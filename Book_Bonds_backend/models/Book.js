import mongoose from 'mongoose';

export const BOOK_CATEGORIES = [
  'textbook',
  'reference',
  'fiction',
  'non-fiction',
  'exam-prep',
  'comics',
  'other',
];

export const BOOK_CONDITIONS = ['new', 'like-new', 'good', 'fair'];
export const LISTING_TYPES = ['sell', 'exchange', 'donate'];
export const BOOK_STATUSES = ['available', 'reserved', 'sold', 'exchanged'];

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [100, 'Author must be at most 100 characters'],
    },
    isbn: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'ISBN must be at most 30 characters'],
    },
    subject: {
      type: String,
      trim: true,
      default: '',
      maxlength: [80, 'Subject must be at most 80 characters'],
    },
    department: {
      type: String,
      required: [true, 'Department or genre group is required'],
      trim: true,
      maxlength: [80, 'Department must be at most 80 characters'],
    },
    semester: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'Semester must be at most 30 characters'],
    },
    category: {
      type: String,
      enum: BOOK_CATEGORIES,
      default: 'textbook',
    },
    condition: {
      type: String,
      enum: BOOK_CONDITIONS,
      required: [true, 'Book condition is required'],
    },
    listingType: {
      type: String,
      enum: LISTING_TYPES,
      required: [true, 'Listing type is required'],
    },
    price: {
      type: Number,
      default: 0,
      min: [0, 'Price cannot be negative'],
    },
    exchangePreference: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Exchange preference must be at most 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description must be at most 1000 characters'],
    },
    images: {
      type: [imageSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 3,
        message: 'A book listing can have at most 3 images.',
      },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: BOOK_STATUSES,
      default: 'available',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

bookSchema.index({
  title: 'text',
  author: 'text',
  subject: 'text',
  department: 'text',
  description: 'text',
});
bookSchema.index({ status: 1, createdAt: -1 });
bookSchema.index({ listingType: 1, category: 1, condition: 1 });

export default mongoose.model('Book', bookSchema);
