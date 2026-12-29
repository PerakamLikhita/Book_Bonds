import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import Navbar from '../components/Navbar';
import BookCard from '../components/BookCard';
import {
  BOOK_CATEGORIES,
  BOOK_CONDITIONS,
  LISTING_TYPES,
} from '../constants/bookOptions';

export default function Explore() {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState({ departments: [], stats: { totalAvailable: 0 } });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    listingType: '',
    category: '',
    condition: '',
    department: '',
    maxPrice: '',
    sort: 'newest',
    page: 1,
  });

  useEffect(() => {
    api
      .get('/books/meta')
      .then((res) => setMeta(res.data))
      .catch(() => {});
  }, []);

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== '' && value !== null)
      );
      const res = await api.get('/books', { params });
      setBooks(res.data.books || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load books right now.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      listingType: '',
      category: '',
      condition: '',
      department: '',
      maxPrice: '',
      sort: 'newest',
      page: 1,
    });
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.listingType ||
      filters.category ||
      filters.condition ||
      filters.department ||
      filters.maxPrice
  );

  return (
    <div className="min-h-screen bg-parchment">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-semibold text-espresso sm:text-4xl">
              Explore the Shelf
            </h1>
            <p className="mt-1.5 text-sm text-stone">
              {meta.stats?.totalAvailable || 0} book
              {meta.stats?.totalAvailable === 1 ? '' : 's'} currently available to buy, swap, or
              claim for free.
            </p>
          </div>

          <Link to="/books/new" className="bb-btn-primary w-fit px-5 py-2.5">
            + Post a Book
          </Link>
        </div>

        {/* Search & filters */}
        <section className="bb-card mt-6 p-4 sm:p-5">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone/70"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="search"
                placeholder="Search by title, author, subject, ISBN, or department..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="bb-input pl-10"
              />
            </div>
            <button type="submit" className="bb-btn-primary px-6">
              Search
            </button>
          </form>

          {/* Listing type pills */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => updateFilter('listingType', '')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filters.listingType === ''
                  ? 'bg-pine text-ivory'
                  : 'bg-linen text-stone hover:text-espresso'
              }`}
            >
              All types
            </button>
            {LISTING_TYPES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => updateFilter('listingType', item.value)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  filters.listingType === item.value
                    ? 'bg-pine text-ivory'
                    : 'bg-linen text-stone hover:text-espresso'
                }`}
              >
                {item.label}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto text-xs font-semibold text-terracotta hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>

          {/* Secondary selects */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
            <select
              aria-label="Filter by category"
              value={filters.category}
              onChange={(e) => updateFilter('category', e.target.value)}
              className="bb-input py-2 text-xs"
            >
              <option value="">All categories</option>
              {BOOK_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by condition"
              value={filters.condition}
              onChange={(e) => updateFilter('condition', e.target.value)}
              className="bb-input py-2 text-xs"
            >
              <option value="">Any condition</option>
              {BOOK_CONDITIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by department"
              value={filters.department}
              onChange={(e) => updateFilter('department', e.target.value)}
              className="bb-input py-2 text-xs"
            >
              <option value="">All departments</option>
              {meta.departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0"
              aria-label="Maximum price"
              placeholder="Max price (₹)"
              value={filters.maxPrice}
              onChange={(e) => updateFilter('maxPrice', e.target.value)}
              className="bb-input py-2 text-xs"
            />

            <select
              aria-label="Sort books"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              className="bb-input col-span-2 py-2 text-xs sm:col-span-1"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </section>

        {/* Results */}
        <section className="mt-7">
          {error && (
            <div className="mb-5 rounded-xl border border-terracotta/30 bg-terracotta-soft px-4 py-3 text-sm font-medium text-terracotta-dark">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="bb-card animate-pulse overflow-hidden">
                  <div className="aspect-[4/3] bg-linen" />
                  <div className="space-y-2.5 p-4">
                    <div className="h-5 w-3/4 rounded bg-linen" />
                    <div className="h-3 w-1/2 rounded bg-linen" />
                    <div className="flex gap-2 pt-2">
                      <div className="h-5 w-14 rounded bg-linen" />
                      <div className="h-5 w-14 rounded bg-linen" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="bb-card flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-pine-soft text-pine">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-7 w-7"
                >
                  <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                  <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                </svg>
              </div>
              <h2 className="mt-4 font-display text-2xl font-semibold text-espresso">
                {hasActiveFilters ? 'No matching books found' : 'The shelf is empty for now'}
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-stone">
                {hasActiveFilters
                  ? 'Try loosening a filter or searching with different keywords.'
                  : 'Be the first in your community to share a book for sale, swap, or free.'}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                {hasActiveFilters && (
                  <button type="button" onClick={resetFilters} className="bb-btn-secondary">
                    Clear filters
                  </button>
                )}
                <Link to="/books/new" className="bb-btn-primary">
                  Post a book
                </Link>
              </div>
            </div>
          ) : (
            <>
              <div className="mb-4 flex items-center justify-between text-xs text-stone">
                <span>
                  Showing <strong className="text-espresso">{books.length}</strong> of{' '}
                  <strong className="text-espresso">{pagination.total}</strong> listings
                </span>
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {books.map((book) => (
                  <BookCard key={book._id} book={book} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
                    }
                    className="bb-btn-secondary px-4 py-2 text-xs"
                  >
                    ← Previous
                  </button>
                  <span className="px-3 text-xs font-semibold text-stone">
                    {pagination.page} / {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        page: Math.min(pagination.totalPages, prev.page + 1),
                      }))
                    }
                    className="bb-btn-secondary px-4 py-2 text-xs"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
