import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name must be at most 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-zA-Z0-9._%+-]+@rguktong\.ac\.in$/i,
        'Email must be a valid @rguktong.ac.in address',
      ],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [80, 'Department must be at most 80 characters'],
    },
    id: {
      type: String,
      required: [true, 'Member/Student ID is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: [40, 'ID must be at most 40 characters'],
    },
    contact: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      match: [/^\d{10}$/, 'Contact number must be exactly 10 digits'],
    },
    year: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'Year must be at most 30 characters'],
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Bio must be at most 300 characters'],
    },
    avatar: {
      type: String,
      trim: true,
      default: '',
    },
    wishlist: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Book' }],
      default: [],
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    resetPasswordToken: {
      type: String,
      select: false,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      select: false,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    department: this.department,
    id: this.id,
    contact: this.contact,
    year: this.year,
    bio: this.bio,
    avatar: this.avatar,
    wishlist: (this.wishlist || []).map((item) => String(item._id || item)),
    ratingAvg: this.ratingAvg || 0,
    ratingCount: this.ratingCount || 0,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

export default mongoose.model('User', userSchema);
