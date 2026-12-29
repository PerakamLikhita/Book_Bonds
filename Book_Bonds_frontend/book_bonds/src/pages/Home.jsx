import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import BookCard from '../components/BookCard';

export default function Home() {
  const { user } = useAuth();
  const [greeting, setGreeting] = useState('');
  const [stats, setStats] = useState({ totalAvailable: 0, totalExchange: 0, totalDonate: 0 });
  const [myCount, setMyCount] = useState(0);
  const [reqSummary, setReqSummary] = useState({ pendingReceived: 0, pendingSent: 0 });
  const [latestBooks, setLatestBooks] = useState([]);
  const [loadingBooks, setLoadingBooks] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get('/user/home').catch(() => null),
      api.get('/books/meta').catch(() => null),
      api.get('/books/mine').catch(() => null),
      api.get('/books', { params: { limit: 4, sort: 'newest' } }).catch(() => null),
      api.get('/requests/summary').catch(() => null),
    ]).then(([homeRes, metaRes, mineRes, latestRes, summaryRes]) => {
      if (!active) return;
      if (homeRes?.data?.message) setGreeting(homeRes.data.message);
      if (metaRes?.data?.stats) setStats(metaRes.data.stats);
      if (Array.isArray(mineRes?.data?.books)) setMyCount(mineRes.data.books.length);
      if (Array.isArray(latestRes?.data?.books)) setLatestBooks(latestRes.data.books);
      if (summaryRes?.data) setReqSummary(summaryRes.data);
      setLoadingBooks(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name?.split(' ')[0] || 'Reader';

  return (
    <div className="min-h-screen bg-parchment">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {/* Hero welcome card */}
        <section className="relative overflow-hidden rounded-3xl bg-pine p-7 text-ivory shadow-card sm:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-pine-light/45" />
          <div className="pointer-events-none absolute -bottom-20 right-20 h-52 w-52 rounded-full bg-terracotta/25" />

          <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-xl">
              <span className="inline-block rounded-full border border-ivory/20 bg-ivory/10 px-3 py-1 text-xs font-medium tracking-wide text-ivory/90">
                {user?.department || 'Member'} · ID {user?.id || '—'}
              </span>
              <h1 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl">
                {greeting || `Welcome back, ${firstName}!`}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-ivory/80 sm:text-base">
                Browse fresh books from your community or list titles sitting idle on your shelf
                for sale, swap, or donation.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/books/new"
                className="inline-flex items-center justify-center rounded-xl bg-terracotta px-5 py-2.5 text-sm font-semibold text-ivory shadow-soft transition hover:bg-terracotta-dark"
              >
                + Post a book
              </Link>
              <Link
                to="/explore"
                className="inline-flex items-center justify-center rounded-xl bg-ivory px-5 py-2.5 text-sm font-semibold text-pine shadow-soft transition hover:bg-linen"
              >
                Explore shelf
              </Link>
            </div>
          </div>
        </section>

        {/* Live stats */}
        <section className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="bb-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone">
              Available Books
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-pine">
              {stats.totalAvailable}
            </p>
          </div>
          <div className="bb-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone">
              Open for Swap
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-terracotta">
              {stats.totalExchange}
            </p>
          </div>
          <div className="bb-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone">
              Free / Donated
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-[#4B705C]">
              {stats.totalDonate}
            </p>
          </div>
          <div className="bb-card p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone">
              My Listings
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="font-display text-3xl font-semibold text-espresso">{myCount}</p>
              <Link to="/profile" className="text-xs font-semibold text-pine hover:underline">
                Manage →
              </Link>
            </div>
          </div>
        </section>

        {/* Latest books */}
        <section className="mt-10">
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-espresso">
                Fresh on the shelf
              </h2>
              <p className="mt-0.5 text-sm text-stone">
                Most recently added books from fellow readers.
              </p>
            </div>
            <Link
              to="/explore"
              className="shrink-0 text-sm font-semibold text-pine hover:text-terracotta hover:underline"
            >
              View all →
            </Link>
          </div>

          {loadingBooks ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="bb-card animate-pulse overflow-hidden">
                  <div className="aspect-[4/3] bg-linen" />
                  <div className="space-y-2 p-4">
                    <div className="h-5 w-2/3 rounded bg-linen" />
                    <div className="h-3 w-1/2 rounded bg-linen" />
                  </div>
                </div>
              ))}
            </div>
          ) : latestBooks.length === 0 ? (
            <div className="bb-card flex flex-col items-center justify-center px-6 py-12 text-center">
              <p className="font-display text-xl font-semibold text-espresso">
                No books listed yet
              </p>
              <p className="mt-1 max-w-md text-sm text-stone">
                Kick off the BookBonds community by listing your first book for sale, swap, or
                donation.
              </p>
              <Link to="/books/new" className="bb-btn-primary mt-5">
                + Post your first book
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {latestBooks.map((book) => (
                <BookCard key={book._id} book={book} />
              ))}
            </div>
          )}
        </section>

        {/* Live requests banner / phase 4 teaser */}
        <section className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Link
            to="/requests"
            className="bb-card flex items-start justify-between gap-4 p-5 transition hover:border-pine/40"
          >
            <div className="flex items-start gap-4">
              <span className="rounded-full bg-pine-soft px-3 py-1 text-xs font-semibold text-pine">
                Live
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-espresso">
                  Exchange & Buy Requests
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone">
                  {reqSummary.pendingReceived > 0
                    ? `You have ${reqSummary.pendingReceived} pending incoming request${
                        reqSummary.pendingReceived === 1 ? '' : 's'
                      } waiting for your review.`
                    : 'Review incoming swap proposals or track your sent buy offers.'}
                </p>
              </div>
            </div>
            <span className="shrink-0 text-sm font-semibold text-pine">→</span>
          </Link>
          <Link
            to="/chat"
            className="bb-card flex items-start justify-between gap-4 p-5 transition hover:border-pine/40"
          >
            <div className="flex items-start gap-4">
              <span className="rounded-full bg-pine-soft px-3 py-1 text-xs font-semibold text-pine">
                Live
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-espresso">
                  Real-Time Chat
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone">
                  Message owners and swap partners instantly with Socket.IO, typing indicators, and
                  unread alerts.
                </p>
              </div>
            </div>
            <span className="shrink-0 text-sm font-semibold text-pine">→</span>
          </Link>
        </section>
      </main>
    </div>
  );
}
