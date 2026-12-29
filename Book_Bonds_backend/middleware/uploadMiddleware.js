import multer from 'multer';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
export const MAX_BOOK_IMAGES = 3;

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_TYPES.has(file.mimetype)) {
    const err = new Error('Only JPEG, PNG, WebP, or GIF images are allowed.');
    err.statusCode = 400;
    return cb(err, false);
  }
  return cb(null, true);
};

export const uploadBookImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_BOOK_IMAGES,
  },
}).array('images', MAX_BOOK_IMAGES);
