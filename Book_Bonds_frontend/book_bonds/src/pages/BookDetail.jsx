import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import RequestModal from '../components/RequestModal';
import {
  BOOK_STATUSES,
  COVER_PALETTES,
  formatPrice,
  getCategoryLabel,
  getConditionLabel,
  getListingTypeLabel,
  getRequestStatusLabel,
  getStatusLabel,
  LISTING_BADGE_STYLES,
  REQUEST_STATUS_STYLES,
  STATUS_BADGE_STYLES,
} from '../constants/bookOptions';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [book, setBook] = useState(null);
  const [myRequest, setMyRequest] = useState(null);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [togglingSave, setTogglingSave] = useState(false);

  const isSaved = (user?.wishlist || []).includes(String(id));

  const handleToggleWishlist = async () => {
    if (!user || togglingSave) return;
    setTogglingSave(true);
    try {
      const res = await api.post(`/user/wishlist/${id}`);
      updateUser({ ...user, wishlist: res.data.wishlist });
      toast.info(res.data.message);
    } catch {
      toast.error('Could not update wishlist.');
    } finally {
      setTogglingSave(false);
    }
  };

  const handleMessageOwner = async () => {
    if (!book?.owner?._id) return;
    setStartingChat(true);
    try {
      const res = await api.post('/chat/conversations', {
        recipientId: book.owner._id,
        bookId: book._id,
      });
      navigate(`/chat/${res.data.conversation._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start conversation.');
      setStartingChat(false);
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.get(`/books/${id}`),
      api.get(`/requests/book/${id}`).catch(() => ({ data: { request: null } })),
    ])
      .then(([bookRes, reqRes]) => {
        if (active) {
          setBook(bookRes.data.book);
          setMyRequest(reqRes.data?.request || null);
          setActiveImageIdx(0);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Book listing not found.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const isOwner = Boolean(user?._id && book?.owner?._id && user._id === book.owner._id);

  const handleStatusChange = async (nextStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/books/${book._id}/status`, { status: nextStatus });
      setBook(res.data.book);
      toast.success(res.data.message || 'Status updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update status.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/books/${book._id}`);
      toast.success('Book listing deleted.');
      navigate('/profile');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete listing.');
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-parchment">
        <Navbar />
        <main className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-stone">
          Loading book details...
        </main>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="min-h-screen bg-parchment">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <div className="bb-card p-10">
            <h1 className="font-display text-2xl font-semibold text-espresso">
              {error || 'Listing unavailable'}
            </h1>
            <p className="mt-2 text-sm text-stone">
              It may have been removed by the owner.
            </p>
            <Link to="/explore" className="bb-btn-primary mt-6">
              ← Back to Explore
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const images = book.images || [];
  const activeImage = images[activeImageIdx];
  const coverGradient = COVER_PALETTES[book.category] || COVER_PALETTES.other;

  return (
    <div className="min-h-screen bg-parchment">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone transition hover:text-pine"
        >
          ← Back to Explore
        </Link>

        <div className="mt-5 grid grid-cols-1 gap-7 lg:grid-cols-5">
          {/* Gallery */}
          <div className="lg:col-span-2">
            <div className="bb-card overflow-hidden">
              <div className="aspect-[3/4] w-full bg-linen">
                {activeImage ? (
                  <img
                    src={activeImage.url}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className={`flex h-full w-full flex-col justify-between bg-gradient-to-br ${coverGradient} p-7 text-ivory`}
                  >
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-ivory/75">
                      {getCategoryLabel(book.category)}
                    </span>
                    <div>
                      <p className="font-display text-3xl font-semibold leading-tight">
                        {book.title}
                      </p>
                      <p className="mt-2 text-sm text-ivory/80">by {book.author}</p>
                    </div>
                    <span className="text-xs text-ivory/65">{book.department}</span>
                  </div>
                )}
              </div>
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {images.map((img, idx) => (
                  <button
                    key={img.publicId}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`aspect-[4/3] overflow-hidden rounded-xl border-2 transition ${
                      idx === activeImageIdx
                        ? 'border-pine'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info & actions */}
          <div className="space-y-5 lg:col-span-3">
            <div className="bb-card p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    LISTING_BADGE_STYLES[book.listingType] || 'bg-espresso text-ivory'
                  }`}
                >
                  {getListingTypeLabel(book.listingType)}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    STATUS_BADGE_STYLES[book.status] || 'bg-linen text-stone'
                  }`}
                >
                  {getStatusLabel(book.status)}
                </span>
                <span className="rounded-full bg-linen px-3 py-1 text-xs font-medium text-stone">
                  {getCategoryLabel(book.category)}
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-semibold leading-tight text-espresso">
                {book.title}
              </h1>
              <p className="mt-1 text-sm text-stone">by {book.author}</p>

              <div className="mt-5 flex items-baseline gap-3">
                <span className="font-display text-3xl font-semibold text-pine">
                  {formatPrice(book)}
                </span>
                {book.listingType === 'exchange' && book.exchangePreference && (
                  <span className="text-xs text-stone">
                    Looking for: <strong className="text-espresso">{book.exchangePreference}</strong>
                  </span>
                )}
              </div>

              {book.description && (
                <div className="mt-5 border-t border-sand pt-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-stone">
                    About this copy
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-espresso/90">
                    {book.description}
                  </p>
                </div>
              )}

              {/* Specs grid */}
              <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-sand pt-4 text-sm sm:grid-cols-3">
                <div className="rounded-xl bg-parchment/80 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-stone">
                    Condition
                  </dt>
                  <dd className="mt-0.5 font-semibold text-espresso">
                    {getConditionLabel(book.condition)}
                  </dd>
                </div>
                <div className="rounded-xl bg-parchment/80 p-3">
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-stone">
                    Department
                  </dt>
                  <dd className="mt-0.5 font-semibold text-espresso">{book.department}</dd>
                </div>
                {book.semester && (
                  <div className="rounded-xl bg-parchment/80 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-stone">
                      Semester
                    </dt>
                    <dd className="mt-0.5 font-semibold text-espresso">{book.semester}</dd>
                  </div>
                )}
                {book.subject && (
                  <div className="rounded-xl bg-parchment/80 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-stone">
                      Subject
                    </dt>
                    <dd className="mt-0.5 font-semibold text-espresso">{book.subject}</dd>
                  </div>
                )}
                {book.isbn && (
                  <div className="rounded-xl bg-parchment/80 p-3">
                    <dt className="text-[11px] font-semibold uppercase tracking-wide text-stone">
                      ISBN / Edition
                    </dt>
                    <dd className="mt-0.5 font-semibold text-espresso">{book.isbn}</dd>
                  </div>
                )}
              </dl>
            </div>

            {/* Owner controls OR seller contact card */}
            {isOwner ? (
              <div className="bb-card p-6">
                <h2 className="font-display text-xl font-semibold text-espresso">
                  Manage your listing
                </h2>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Link to={`/books/${book._id}/edit`} className="bb-btn-primary">
                    Edit details
                  </Link>

                  <select
                    aria-label="Update listing status"
                    value={book.status}
                    disabled={updatingStatus}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    className="bb-input w-auto py-2.5 text-sm font-medium"
                  >
                    {BOOK_STATUSES.map((item) => (
                      <option key={item.value} value={item.value}>
                        Status: {item.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="rounded-xl border border-terracotta/40 bg-terracotta-soft px-4 py-2.5 text-sm font-semibold text-terracotta-dark transition hover:bg-terracotta hover:text-ivory"
                  >
                    Delete
                  </button>
                </div>

                {confirmDelete && (
                  <div className="mt-4 rounded-xl border border-terracotta/30 bg-terracotta-soft/70 p-4">
                    <p className="text-sm font-medium text-espresso">
                      Permanently delete <strong>{book.title}</strong> and its images?
                    </p>
                    <div className="mt-3 flex gap-2.5">
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={handleDelete}
                        className="rounded-lg bg-terracotta px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-terracotta-dark disabled:opacity-60"
                      >
                        {deleting ? 'Deleting...' : 'Yes, delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-lg border border-sand bg-ivory px-4 py-2 text-xs font-semibold text-espresso"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bb-card p-6">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-stone">
                  Listed by
                </h2>
                <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-xl font-semibold text-espresso">
                        {book.owner?.name}
                      </p>
                      {book.owner?.ratingCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF3E4] px-2.5 py-0.5 text-xs font-semibold text-[#8E5D1A]">
                          ★ {book.owner.ratingAvg.toFixed(1)}
                          <span className="font-normal text-stone">
                            ({book.owner.ratingCount})
                          </span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone">
                      {book.owner?.department}
                      {book.owner?.year ? ` · ${book.owner.year}` : ''}
                    </p>
                    {(book.owner?.contact || book.owner?.email) && (
                      <div className="mt-2 space-y-1 text-xs text-espresso">
                        {book.owner.email && <p>Email: {book.owner.email}</p>}
                        {book.owner.contact && <p>Phone: {book.owner.contact}</p>}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col items-start gap-2 sm:items-end">
                    {myRequest && ['pending', 'accepted'].includes(myRequest.status) ? (
                      <div className="flex flex-col items-start gap-2 sm:items-end">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            REQUEST_STATUS_STYLES[myRequest.status] || 'bg-linen text-stone'
                          }`}
                        >
                          Request {getRequestStatusLabel(myRequest.status)}
                        </span>
                        <Link
                          to="/requests"
                          className="text-xs font-semibold text-pine hover:text-terracotta hover:underline"
                        >
                          View in Requests →
                        </Link>
                      </div>
                    ) : book.status === 'available' ? (
                      <button
                        type="button"
                        onClick={() => setShowRequestModal(true)}
                        className="bb-btn-primary px-6 py-2.5"
                      >
                        {book.listingType === 'sell'
                          ? 'Request to Buy'
                          : book.listingType === 'exchange'
                          ? 'Propose Exchange'
                          : 'Claim Free Book'}
                      </button>
                    ) : (
                      <span className="rounded-full bg-linen px-3.5 py-1.5 text-xs font-semibold text-stone">
                        Currently {getStatusLabel(book.status)}
                      </span>
                    )}
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <button
                        type="button"
                        disabled={togglingSave}
                        onClick={handleToggleWishlist}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                          isSaved
                            ? 'border-terracotta/40 bg-terracotta-soft text-terracotta-dark'
                            : 'border-sand bg-ivory text-stone hover:border-pine/40 hover:text-espresso'
                        }`}
                      >
                        {isSaved ? 'Saved' : 'Save'}
                      </button>
                      <button
                        type="button"
                        disabled={startingChat}
                        onClick={handleMessageOwner}
                        className="bb-btn-secondary px-4 py-2 text-xs"
                      >
                        {startingChat ? 'Opening...' : 'Message Owner'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {showRequestModal && (
        <RequestModal
          book={book}
          onClose={() => setShowRequestModal(false)}
          onCreated={(created) => {
            setMyRequest(created);
            setShowRequestModal(false);
          }}
        />
      )}
    </div>
  );
}
