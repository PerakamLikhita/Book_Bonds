import mongoose from 'mongoose';

export const REQUEST_TYPES = ['buy', 'exchange', 'claim'];
export const REQUEST_STATUSES = [
  'pending',
  'accepted',
  'rejected',
  'cancelled',
  'completed',
];

const requestSchema = new mongoose.Schema(
  {
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestType: {
      type: String,
      enum: REQUEST_TYPES,
      required: true,
    },
    offeredBook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      default: null,
    },
    offeredPrice: {
      type: Number,
      default: null,
      min: [0, 'Offered price cannot be negative'],
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Message must be at most 500 characters'],
    },
    responseNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Response note must be at most 300 characters'],
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

requestSchema.index({ book: 1, requester: 1, status: 1 });
requestSchema.index({ owner: 1, status: 1, createdAt: -1 });
requestSchema.index({ requester: 1, status: 1, createdAt: -1 });

export default mongoose.model('Request', requestSchema);
