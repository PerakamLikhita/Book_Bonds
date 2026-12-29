import { useState } from 'react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

const LABELS = {
  1: 'Needs work',
  2: 'Fair',
  3: 'Good',
  4: 'Great',
  5: 'Wonderful',
};

export default function ReviewModal({ request, partnerName, onClose, onSubmitted }) {
  const toast = useToast();
  const [rating, setRating] = useState(5);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post('/reviews', {
        requestId: request._id,
        rating,
        comment: comment.trim(),
      });
      toast.success(res.data.message || 'Rating submitted!');
      onSubmitted(request._id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit rating.');
    } finally {
      setSubmitting(false);
    }
  };

  const activeStars = hovered || rating;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="bb-card w-full max-w-md p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-espresso">
              Rate your exchange
            </h2>
            <p className="mt-1 text-xs text-stone">
              How was your experience with{' '}
              <strong className="text-espresso">{partnerName || 'this reader'}</strong>?
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-stone hover:bg-linen hover:text-espresso"
            aria-label="Close rating modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="flex flex-col items-center rounded-xl bg-parchment/80 py-4">
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  onClick={() => setRating(star)}
                  className="p-1 text-3xl leading-none transition hover:scale-110"
                  aria-label={`Rate ${star} stars`}
                >
                  <span className={star <= activeStars ? 'text-[#D48A29]' : 'text-sand'}>
                    ★
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs font-semibold text-pine">{LABELS[activeStars]}</p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="review-comment" className="bb-label">
                Short comment (optional)
              </label>
              <span className="text-[11px] text-stone">{comment.length}/400</span>
            </div>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={400}
              placeholder="Friendly meetup, book matched description..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="bb-input resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={onClose} className="bb-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="bb-btn-primary">
              {submitting ? 'Submitting...' : 'Submit rating'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
