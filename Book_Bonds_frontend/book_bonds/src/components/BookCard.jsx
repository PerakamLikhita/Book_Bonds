import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  COVER_PALETTES,
  formatPrice,
  getCategoryLabel,
  getConditionLabel,
  getListingTypeLabel,
  LISTING_BADGE_STYLES,
  STATUS_BADGE_STYLES,
  getStatusLabel,
} from '../constants/bookOptions';

export default function BookCard({ book, showStatus = false, onWishlistChange }) {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [togglingSave, setTogglingSave] = useState(false);

  const coverUrl = book.images?.[0]?.url;
  const coverGradient = COVER_PALETTES[book.category] || COVER_PALETTES.other;
  const isSaved = (user?.wishlist || []).includes(String(book._id));

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user || togglingSave) return;

    setTogglingSave(true);
    try {
      const res = await api.post(`/user/wishlist/${book._id}`);
      updateUser({ ...user, wishlist: res.data.wishlist });
      toast.info(res.data.message);
      if (onWishlistChange) onWishlistChange(book._id, res.data.saved);
    } catch {
      toast.error('Could not update wishlist.');
    } finally {
      setTogglingSave(false);
    }
  };

  return (
    <Link
      to={`/books/${book._id}`}
      className="group bb-card flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-1 hover:border-pine/35"
    >
      {/* Cover media or curated typographic cover */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-linen">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={book.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className={`flex h-full w-full flex-col justify-between bg-gradient-to-br ${coverGradient} p-5 text-ivory`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-ivory/75">
                {getCategoryLabel(book.category)}
              </span>
              <span className="h-1.5 w-6 rounded-full bg-ivory/35" />
            </div>
            <div>
              <p className="line-clamp-2 font-display text-lg font-semibold leading-snug text-ivory">
                {book.title}
              </p>
              <p className="mt-1 truncate text-xs text-ivory/75">{book.author}</p>
            </div>
          </div>
        )}

        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${
            LISTING_BADGE_STYLES[book.listingType] || 'bg-espresso text-ivory'
          }`}
        >
          {getListingTypeLabel(book.listingType)}
        </span>

        {showStatus && book.status ? (
          <span
            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm ${
              STATUS_BADGE_STYLES[book.status] || 'bg-linen text-stone'
            }`}
          >
            {getStatusLabel(book.status)}
          </span>
        ) : (
          user && (
            <button
              type="button"
              disabled={togglingSave}
              onClick={handleToggleWishlist}
              aria-label={isSaved ? 'Remove from saved books' : 'Save book to wishlist'}
              className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition ${
                isSaved
                  ? 'bg-terracotta text-ivory'
                  : 'bg-ivory/90 text-stone hover:bg-ivory hover:text-terracotta'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                fill={isSaved ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
              </svg>
            </button>
          )
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-display text-lg font-semibold text-espresso transition group-hover:text-pine">
            {book.title}
          </h3>
          <span className="shrink-0 text-base font-bold text-pine">{formatPrice(book)}</span>
        </div>

        <p className="mt-0.5 truncate text-xs text-stone">by {book.author}</p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-md bg-linen px-2 py-0.5 text-[11px] font-medium text-espresso">
            {book.department}
          </span>
          <span className="rounded-md bg-pine-soft px-2 py-0.5 text-[11px] font-medium text-pine">
            {getConditionLabel(book.condition)}
          </span>
        </div>

        {book.owner?.name && (
          <div className="mt-auto flex items-center justify-between border-t border-sand/70 pt-3 text-[11px] text-stone">
            <span className="truncate">Listed by {book.owner.name}</span>
            <span className="shrink-0 font-semibold text-pine group-hover:text-terracotta">
              View →
            </span>
          </div>
        )}
      </div>
    </Link>
  );
}
