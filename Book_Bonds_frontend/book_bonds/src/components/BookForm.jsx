import { useEffect, useState } from 'react';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  LISTING_TYPES,
} from '../constants/bookOptions';

const MAX_IMAGES = 3;
const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const EMPTY_IMAGES = [];

export default function BookForm({
  initialValues,
  existingImages = EMPTY_IMAGES,
  onSubmit,
  onCancel,
  submitting = false,
  submitLabel = 'Publish listing',
  cloudinaryEnabled = true,
}) {
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    isbn: '',
    subject: '',
    department: '',
    semester: '',
    category: 'textbook',
    condition: 'good',
    listingType: 'sell',
    price: '',
    exchangePreference: '',
    description: '',
    ...initialValues,
  });

  const [errors, setErrors] = useState({});
  const [keptImages, setKeptImages] = useState(existingImages);
  const [removedPublicIds, setRemovedPublicIds] = useState([]);
  const [newFiles, setNewFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  const existingImagesKey = existingImages.map((img) => img.publicId).join('|');

  useEffect(() => {
    setKeptImages(existingImages);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingImagesKey]);

  useEffect(() => {
    const urls = newFiles.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setPreviews(urls);
    return () => {
      urls.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, [newFiles]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'listingType' && value !== 'sell' ? { price: '' } : {}),
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleFilesSelected = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (picked.length === 0) return;

    const totalCurrent = keptImages.length + newFiles.length;
    if (totalCurrent + picked.length > MAX_IMAGES) {
      setErrors((prev) => ({
        ...prev,
        images: `You can attach at most ${MAX_IMAGES} images per listing.`,
      }));
      return;
    }

    for (const file of picked) {
      if (!ALLOWED_MIME.includes(file.type)) {
        setErrors((prev) => ({
          ...prev,
          images: 'Only JPEG, PNG, WebP, or GIF images are allowed.',
        }));
        return;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setErrors((prev) => ({
          ...prev,
          images: `${file.name} exceeds the 5 MB limit.`,
        }));
        return;
      }
    }

    setErrors((prev) => ({ ...prev, images: '' }));
    setNewFiles((prev) => [...prev, ...picked]);
  };

  const removeExistingImage = (publicId) => {
    setKeptImages((prev) => prev.filter((img) => img.publicId !== publicId));
    setRemovedPublicIds((prev) => [...prev, publicId]);
  };

  const removeNewFile = (index) => {
    setNewFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validate = () => {
    const nextErrors = {};

    if (!formData.title.trim()) nextErrors.title = 'Book title is required.';
    if (!formData.author.trim()) nextErrors.author = 'Author name is required.';
    if (!formData.department.trim()) nextErrors.department = 'Department is required.';

    if (formData.listingType === 'sell') {
      const numPrice = Number(formData.price);
      if (formData.price === '' || Number.isNaN(numPrice) || numPrice <= 0) {
        nextErrors.price = 'Enter a valid price greater than 0.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (key === 'price' && formData.listingType !== 'sell') {
        payload.append(key, '0');
      } else {
        payload.append(key, typeof value === 'string' ? value.trim() : value);
      }
    });

    if (removedPublicIds.length > 0) {
      payload.append('removedPublicIds', JSON.stringify(removedPublicIds));
    }

    newFiles.forEach((file) => {
      payload.append('images', file);
    });

    const serverErrors = await onSubmit(payload);
    if (serverErrors && typeof serverErrors === 'object') {
      setErrors((prev) => ({ ...prev, ...serverErrors }));
    }
  };

  const totalImages = keptImages.length + newFiles.length;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Listing type selector */}
      <div>
        <span className="bb-label">How are you sharing this book?</span>
        <div className="grid grid-cols-3 gap-2.5">
          {LISTING_TYPES.map((type) => {
            const active = formData.listingType === type.value;
            return (
              <button
                key={type.value}
                type="button"
                onClick={() => handleChange({ target: { name: 'listingType', value: type.value } })}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'border-pine bg-pine text-ivory shadow-soft'
                    : 'border-sand bg-ivory text-stone hover:border-pine/40 hover:text-espresso'
                }`}
              >
                {type.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Core details */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="book-title" className="bb-label">
            Book title <span className="text-terracotta">*</span>
          </label>
          <input
            id="book-title"
            name="title"
            type="text"
            placeholder="e.g. Introduction to Algorithms (CLRS)"
            value={formData.title}
            onChange={handleChange}
            className={`bb-input ${errors.title ? 'bb-input-error' : ''}`}
          />
          {errors.title && (
            <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.title}</p>
          )}
        </div>

        <div>
          <label htmlFor="book-author" className="bb-label">
            Author <span className="text-terracotta">*</span>
          </label>
          <input
            id="book-author"
            name="author"
            type="text"
            placeholder="e.g. Thomas H. Cormen"
            value={formData.author}
            onChange={handleChange}
            className={`bb-input ${errors.author ? 'bb-input-error' : ''}`}
          />
          {errors.author && (
            <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.author}</p>
          )}
        </div>

        <div>
          <label htmlFor="book-department" className="bb-label">
            Department / Group <span className="text-terracotta">*</span>
          </label>
          <input
            id="book-department"
            name="department"
            type="text"
            placeholder="e.g. CSE, ECE, General"
            value={formData.department}
            onChange={handleChange}
            className={`bb-input ${errors.department ? 'bb-input-error' : ''}`}
          />
          {errors.department && (
            <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.department}</p>
          )}
        </div>

        <div>
          <label htmlFor="book-category" className="bb-label">
            Category
          </label>
          <select
            id="book-category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            className="bb-input"
          >
            {BOOK_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="book-condition" className="bb-label">
            Condition
          </label>
          <select
            id="book-condition"
            name="condition"
            value={formData.condition}
            onChange={handleChange}
            className="bb-input"
          >
            {BOOK_CONDITIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {formData.listingType === 'sell' && (
          <div>
            <label htmlFor="book-price" className="bb-label">
              Price (₹) <span className="text-terracotta">*</span>
            </label>
            <input
              id="book-price"
              name="price"
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 250"
              value={formData.price}
              onChange={handleChange}
              className={`bb-input ${errors.price ? 'bb-input-error' : ''}`}
            />
            {errors.price && (
              <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.price}</p>
            )}
          </div>
        )}

        {formData.listingType === 'exchange' && (
          <div className="sm:col-span-2">
            <label htmlFor="book-exchange" className="bb-label">
              Looking to swap for (optional)
            </label>
            <input
              id="book-exchange"
              name="exchangePreference"
              type="text"
              placeholder="e.g. Operating Systems textbook or sci-fi novel"
              value={formData.exchangePreference}
              onChange={handleChange}
              className="bb-input"
            />
          </div>
        )}

        <div>
          <label htmlFor="book-subject" className="bb-label">
            Subject (optional)
          </label>
          <input
            id="book-subject"
            name="subject"
            type="text"
            placeholder="e.g. Data Structures"
            value={formData.subject}
            onChange={handleChange}
            className="bb-input"
          />
        </div>

        <div>
          <label htmlFor="book-semester" className="bb-label">
            Semester (optional)
          </label>
          <input
            id="book-semester"
            name="semester"
            type="text"
            placeholder="e.g. E2 Sem 1"
            value={formData.semester}
            onChange={handleChange}
            className="bb-input"
          />
        </div>

        <div>
          <label htmlFor="book-isbn" className="bb-label">
            ISBN / Edition (optional)
          </label>
          <input
            id="book-isbn"
            name="isbn"
            type="text"
            placeholder="e.g. 4th Edition"
            value={formData.isbn}
            onChange={handleChange}
            className="bb-input"
          />
        </div>
      </div>

      {/* Description */}
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="book-description" className="bb-label">
            Description (optional)
          </label>
          <span className="text-[11px] text-stone">{formData.description.length}/1000</span>
        </div>
        <textarea
          id="book-description"
          name="description"
          rows={4}
          maxLength={1000}
          placeholder="Mention highlights, annotations, missing pages, or pickup preferences..."
          value={formData.description}
          onChange={handleChange}
          className="bb-input resize-none"
        />
      </div>

      {/* Cloudinary images */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="bb-label mb-0">
            Book photos (optional · up to {MAX_IMAGES})
          </span>
          <span className="text-[11px] text-stone">
            {totalImages}/{MAX_IMAGES} attached
          </span>
        </div>

        {!cloudinaryEnabled && (
          <div className="mb-3 rounded-xl border border-[#E5C99B] bg-[#FBF3E4] px-3.5 py-2.5 text-xs text-[#7C5318]">
            Cloudinary keys are not set in <code>Book_Bonds_backend/.env</code> yet. You can still
            publish this listing without photos — a styled cover will be generated automatically.
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          {keptImages.map((img) => (
            <div
              key={img.publicId}
              className="relative aspect-[4/3] overflow-hidden rounded-xl border border-sand bg-linen"
            >
              <img src={img.url} alt="Book cover" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeExistingImage(img.publicId)}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-espresso/80 text-xs font-bold text-ivory transition hover:bg-terracotta"
                aria-label="Remove image"
              >
                ×
              </button>
            </div>
          ))}

          {previews.map((item, idx) => (
            <div
              key={item.url}
              className="relative aspect-[4/3] overflow-hidden rounded-xl border border-pine/30 bg-linen"
            >
              <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removeNewFile(idx)}
                className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-espresso/80 text-xs font-bold text-ivory transition hover:bg-terracotta"
                aria-label="Remove selected image"
              >
                ×
              </button>
            </div>
          ))}

          {totalImages < MAX_IMAGES && (
            <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-sand bg-parchment/60 px-2 text-center text-xs font-medium text-stone transition hover:border-pine/50 hover:bg-pine-soft/40 hover:text-pine">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              <span>Add photo</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                multiple
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>
          )}
        </div>

        <p className="mt-2 text-[11px] text-stone">
          JPEG, PNG, WebP, or GIF · max 5 MB each · auto-optimized via Cloudinary.
        </p>

        {errors.images && (
          <p className="mt-1 text-xs font-medium text-terracotta-dark">{errors.images}</p>
        )}
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-sand pt-5">
        {onCancel && (
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="bb-btn-secondary px-5 py-3"
          >
            Cancel
          </button>
        )}
        <button type="submit" disabled={submitting} className="bb-btn-primary px-6 py-3">
          {submitting ? 'Saving listing...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
