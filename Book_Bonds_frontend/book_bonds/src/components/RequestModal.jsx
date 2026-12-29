import { useEffect, useState } from 'react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function RequestModal({ book, onClose, onCreated }) {
  const toast = useToast();

  const isSell = book.listingType === 'sell';
  const isExchange = book.listingType === 'exchange';

  const [offeredPrice, setOfferedPrice] = useState(isSell ? String(book.price || '') : '');
  const [offeredBookId, setOfferedBookId] = useState('');
  const [message, setMessage] = useState('');
  const [myAvailableBooks, setMyAvailableBooks] = useState([]);
  const [loadingMyBooks, setLoadingMyBooks] = useState(isExchange);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isExchange) return;
    let active = true;
    api
      .get('/books/mine')
      .then((res) => {
        if (!active) return;
        const available = (res.data.books || []).filter(
          (item) => item.status === 'available' && item._id !== book._id
        );
        setMyAvailableBooks(available);
      })
      .catch(() => {
        if (active) setMyAvailableBooks([]);
      })
      .finally(() => {
        if (active) setLoadingMyBooks(false);
      });
    return () => {
      active = false;
    };
  }, [isExchange, book._id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSell) {
      const numeric = Number(offeredPrice);
      if (offeredPrice === '' || Number.isNaN(numeric) || numeric <= 0) {
        setError('Please enter a valid offer price greater than 0.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        bookId: book._id,
        message: message.trim(),
        ...(isSell ? { offeredPrice: Number(offeredPrice) } : {}),
        ...(isExchange && offeredBookId ? { offeredBookId } : {}),
      };
      const res = await api.post('/requests', payload);
      toast.success(res.data.message || 'Request sent!');
      onCreated(res.data.request);
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not send request.';
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const titleText = isSell
    ? 'Request to Buy'
    : isExchange
    ? 'Propose a Book Swap'
    : 'Claim Free Book';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="request-modal-title"
    >
      <div className="bb-card w-full max-w-md p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="request-modal-title"
              className="font-display text-2xl font-semibold text-espresso"
            >
              {titleText}
            </h2>
            <p className="mt-1 text-xs text-stone">
              For <strong className="text-espresso">{book.title}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-lg text-stone transition hover:bg-linen hover:text-espresso"
            aria-label="Close dialog"
          >
            ×
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-terracotta/30 bg-terracotta-soft px-3.5 py-2.5 text-xs font-medium text-terracotta-dark">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {isSell && (
            <div>
              <label htmlFor="req-price" className="bb-label">
                Your offer price (₹)
              </label>
              <input
                id="req-price"
                type="number"
                min="1"
                step="1"
                value={offeredPrice}
                onChange={(e) => setOfferedPrice(e.target.value)}
                className="bb-input"
              />
              <p className="mt-1 text-[11px] text-stone">
                Asking price: ₹{Number(book.price || 0).toLocaleString('en-IN')}
              </p>
            </div>
          )}

          {isExchange && (
            <div>
              <label htmlFor="req-swap-book" className="bb-label">
                Offer one of your books (optional)
              </label>
              {book.exchangePreference && (
                <p className="mb-2 rounded-lg bg-parchment px-3 py-2 text-xs text-stone">
                  Owner prefers:{' '}
                  <strong className="text-espresso">{book.exchangePreference}</strong>
                </p>
              )}
              {loadingMyBooks ? (
                <p className="text-xs text-stone">Loading your available listings...</p>
              ) : (
                <select
                  id="req-swap-book"
                  value={offeredBookId}
                  onChange={(e) => setOfferedBookId(e.target.value)}
                  className="bb-input"
                >
                  <option value="">No specific book attached (discuss later)</option>
                  {myAvailableBooks.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.title} — {item.author}
                    </option>
                  ))}
                </select>
              )}
              {!loadingMyBooks && myAvailableBooks.length === 0 && (
                <p className="mt-1.5 text-[11px] text-stone">
                  You don&apos;t have any available listings yet — you can still send a note with
                  what you have to swap!
                </p>
              )}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="req-message" className="bb-label">
                Message to owner (optional)
              </label>
              <span className="text-[11px] text-stone">{message.length}/500</span>
            </div>
            <textarea
              id="req-message"
              rows={3}
              maxLength={500}
              placeholder="Mention when/where you can meet up or ask a quick question..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="bb-input resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="bb-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="bb-btn-primary">
              {submitting ? 'Sending...' : 'Send request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
