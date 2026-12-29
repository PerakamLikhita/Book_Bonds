import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import ReviewModal from '../components/ReviewModal';
import {
  getRequestStatusLabel,
  REQUEST_STATUSES,
  REQUEST_STATUS_STYLES,
  REQUEST_TYPE_LABELS,
} from '../constants/bookOptions';

export default function Requests() {
  const toast = useToast();
  const navigate = useNavigate();
  const { refreshCounts } = useSocket();

  const [activeTab, setActiveTab] = useState('received');
  const [statusFilter, setStatusFilter] = useState('');
  const [requests, setRequests] = useState([]);
  const [summary, setSummary] = useState({ pendingReceived: 0, pendingSent: 0, acceptedCount: 0 });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notes, setNotes] = useState({});
  const [confirmCancelId, setConfirmCancelId] = useState('');
  const [reviewedIds, setReviewedIds] = useState([]);
  const [reviewTarget, setReviewTarget] = useState(null);

  const loadSummary = useCallback(() => {
    api
      .get('/requests/summary')
      .then((res) => setSummary(res.data))
      .catch(() => {});
    api
      .get('/reviews/mine-given')
      .then((res) => setReviewedIds(res.data?.requestIds || []))
      .catch(() => {});
  }, []);

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = activeTab === 'received' ? '/requests/received' : '/requests/sent';
      const params = statusFilter ? { status: statusFilter } : {};
      const res = await api.get(endpoint, { params });
      setRequests(res.data.requests || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load requests.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, statusFilter, toast]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleAction = async (requestId, nextStatus) => {
    setBusyId(requestId);
    try {
      const payload = {
        status: nextStatus,
        ...(notes[requestId]?.trim() ? { responseNote: notes[requestId].trim() } : {}),
      };
      const res = await api.patch(`/requests/${requestId}/status`, payload);
      toast.success(res.data.message || 'Request updated.');
      setConfirmCancelId('');
      setNotes((prev) => ({ ...prev, [requestId]: '' }));
      await Promise.all([fetchRequests(), loadSummary(), refreshCounts()]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update request.');
    } finally {
      setBusyId('');
    }
  };

  const handleOpenChat = async (recipientId, bookId) => {
    if (!recipientId) return;
    try {
      const res = await api.post('/chat/conversations', { recipientId, bookId });
      navigate(`/chat/${res.data.conversation._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not open chat.');
    }
  };

  return (
    <div className="min-h-screen bg-parchment">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-semibold text-espresso sm:text-4xl">
              Book Requests
            </h1>
            <p className="mt-1.5 text-sm text-stone">
              Review incoming swap proposals, manage buy offers, and track handoffs.
            </p>
          </div>
          <Link to="/explore" className="bb-btn-secondary w-fit">
            Explore more books
          </Link>
        </div>

        {/* Summary pills */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-xl border border-sand bg-ivory p-1">
            <button
              type="button"
              onClick={() => setActiveTab('received')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'received'
                  ? 'bg-pine text-ivory shadow-sm'
                  : 'text-stone hover:text-espresso'
              }`}
            >
              Received
              {summary.pendingReceived > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    activeTab === 'received'
                      ? 'bg-terracotta text-ivory'
                      : 'bg-terracotta-soft text-terracotta-dark'
                  }`}
                >
                  {summary.pendingReceived}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sent')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activeTab === 'sent'
                  ? 'bg-pine text-ivory shadow-sm'
                  : 'text-stone hover:text-espresso'
              }`}
            >
              Sent
              {summary.pendingSent > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    activeTab === 'sent' ? 'bg-ivory/20 text-ivory' : 'bg-linen text-stone'
                  }`}
                >
                  {summary.pendingSent}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('')}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                statusFilter === ''
                  ? 'bg-espresso text-ivory'
                  : 'bg-linen text-stone hover:text-espresso'
              }`}
            >
              All
            </button>
            {REQUEST_STATUSES.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setStatusFilter(item.value)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === item.value
                    ? 'bg-espresso text-ivory'
                    : 'bg-linen text-stone hover:text-espresso'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <section className="mt-6 space-y-4">
          {loading ? (
            <div className="bb-card p-10 text-center text-sm text-stone">
              Loading requests...
            </div>
          ) : requests.length === 0 ? (
            <div className="bb-card flex flex-col items-center justify-center px-6 py-16 text-center">
              <h2 className="font-display text-2xl font-semibold text-espresso">
                No {statusFilter ? getRequestStatusLabel(statusFilter).toLowerCase() : ''}{' '}
                requests here
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-stone">
                {activeTab === 'received'
                  ? 'When readers propose buying, swapping, or claiming your listed books, they will appear here.'
                  : 'Browse the shelf and send a buy or swap request to connect with a book owner.'}
              </p>
              <Link
                to={activeTab === 'received' ? '/books/new' : '/explore'}
                className="bb-btn-primary mt-5"
              >
                {activeTab === 'received' ? '+ Post a book' : 'Explore books'}
              </Link>
            </div>
          ) : (
            requests.map((req) => {
              const otherParty = activeTab === 'received' ? req.requester : req.owner;
              const isBusy = busyId === req._id;
              const showContact = ['accepted', 'completed'].includes(req.status);
              const createdLabel = req.createdAt
                ? new Date(req.createdAt).toLocaleDateString(undefined, {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : '';

              return (
                <article key={req._id} className="bb-card p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            REQUEST_STATUS_STYLES[req.status] || 'bg-linen text-stone'
                          }`}
                        >
                          {getRequestStatusLabel(req.status)}
                        </span>
                        <span className="rounded-full bg-linen px-2.5 py-0.5 text-[11px] font-medium text-stone">
                          {REQUEST_TYPE_LABELS[req.requestType] || req.requestType}
                        </span>
                        <span className="text-[11px] text-stone">{createdLabel}</span>
                      </div>

                      <h3 className="font-display text-xl font-semibold text-espresso">
                        {req.book ? (
                          <Link
                            to={`/books/${req.book._id}`}
                            className="transition hover:text-pine hover:underline"
                          >
                            {req.book.title}
                          </Link>
                        ) : (
                          'Listing removed'
                        )}
                      </h3>

                      <p className="text-xs text-stone">
                        {activeTab === 'received' ? 'From' : 'Owner'}:{' '}
                        <strong className="text-espresso">{otherParty?.name || 'Member'}</strong>
                        {otherParty?.department ? ` · ${otherParty.department}` : ''}
                        {otherParty?.year ? ` · ${otherParty.year}` : ''}
                      </p>

                      {req.requestType === 'buy' && req.offeredPrice != null && (
                        <p className="text-sm font-semibold text-pine">
                          Offer: ₹{Number(req.offeredPrice).toLocaleString('en-IN')}
                          {req.book?.price != null && req.offeredPrice !== req.book.price && (
                            <span className="ml-2 text-xs font-normal text-stone">
                              (Asking ₹{Number(req.book.price).toLocaleString('en-IN')})
                            </span>
                          )}
                        </p>
                      )}

                      {req.offeredBook && (
                        <p className="rounded-lg bg-parchment px-3 py-2 text-xs text-espresso">
                          Offered swap book:{' '}
                          <Link
                            to={`/books/${req.offeredBook._id}`}
                            className="font-semibold text-pine hover:underline"
                          >
                            {req.offeredBook.title}
                          </Link>{' '}
                          <span className="text-stone">by {req.offeredBook.author}</span>
                        </p>
                      )}

                      {req.message && (
                        <p className="rounded-lg border border-sand/80 bg-ivory px-3.5 py-2.5 text-sm text-espresso/90">
                          &ldquo;{req.message}&rdquo;
                        </p>
                      )}

                      {req.responseNote && (
                        <p className="text-xs text-stone">
                          Owner note: <span className="text-espresso">{req.responseNote}</span>
                        </p>
                      )}

                      {showContact && (otherParty?.email || otherParty?.contact) && (
                        <div className="mt-2 inline-flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-pine-soft px-3.5 py-2 text-xs font-medium text-pine">
                          <span>Handoff contact unlocked:</span>
                          {otherParty.email && <strong>{otherParty.email}</strong>}
                          {otherParty.contact && <strong>{otherParty.contact}</strong>}
                        </div>
                      )}
                    </div>

                    {/* Actions column */}
                    <div className="flex shrink-0 flex-col gap-2 sm:w-56">
                      {activeTab === 'received' && req.status === 'pending' && (
                        <>
                          <input
                            type="text"
                            maxLength={300}
                            placeholder="Optional note (e.g. meetup spot)"
                            value={notes[req._id] || ''}
                            onChange={(e) =>
                              setNotes((prev) => ({ ...prev, [req._id]: e.target.value }))
                            }
                            className="bb-input py-2 text-xs"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAction(req._id, 'accepted')}
                              className="bb-btn-primary flex-1 px-3 py-2 text-xs"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleAction(req._id, 'rejected')}
                              className="flex-1 rounded-xl border border-terracotta/40 bg-terracotta-soft px-3 py-2 text-xs font-semibold text-terracotta-dark transition hover:bg-terracotta hover:text-ivory disabled:opacity-60"
                            >
                              Decline
                            </button>
                          </div>
                        </>
                      )}

                      {activeTab === 'received' && req.status === 'accepted' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction(req._id, 'completed')}
                          className="bb-btn-primary px-4 py-2 text-xs"
                        >
                          Mark Completed
                        </button>
                      )}

                      {req.status === 'pending' && activeTab === 'sent' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAction(req._id, 'cancelled')}
                          className="bb-btn-secondary px-4 py-2 text-xs"
                        >
                          Cancel Request
                        </button>
                      )}

                      {req.status === 'accepted' &&
                        (confirmCancelId === req._id ? (
                          <div className="rounded-xl border border-terracotta/30 bg-terracotta-soft/70 p-2.5 text-center">
                            <p className="text-[11px] font-medium text-espresso">
                              Re-open book as available?
                            </p>
                            <div className="mt-2 flex gap-1.5">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleAction(req._id, 'cancelled')}
                                className="flex-1 rounded-lg bg-terracotta px-2 py-1 text-[11px] font-semibold text-ivory"
                              >
                                Yes
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId('')}
                                className="flex-1 rounded-lg border border-sand bg-ivory px-2 py-1 text-[11px] font-semibold text-espresso"
                              >
                                No
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(req._id)}
                            className="bb-btn-secondary px-4 py-2 text-xs"
                          >
                            Cancel & Release
                          </button>
                        ))}

                      {req.status === 'completed' &&
                        (reviewedIds.includes(String(req._id)) ? (
                          <span className="rounded-xl bg-pine-soft px-4 py-2 text-center text-xs font-semibold text-pine">
                            Rated ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setReviewTarget({
                                request: req,
                                partnerName: otherParty?.name || 'this reader',
                              })
                            }
                            className="rounded-xl border border-[#E2C693] bg-[#FBF3E4] px-4 py-2 text-xs font-semibold text-[#8E5D1A] transition hover:bg-[#F5E6C8]"
                          >
                            ★ Rate Exchange
                          </button>
                        ))}

                      {otherParty?._id && req.book?._id && (
                        <button
                          type="button"
                          onClick={() => handleOpenChat(otherParty._id, req.book._id)}
                          className="bb-btn-secondary px-4 py-2 text-xs"
                        >
                          Message {otherParty.name?.split(' ')[0] || 'reader'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </main>

      {reviewTarget && (
        <ReviewModal
          request={reviewTarget.request}
          partnerName={reviewTarget.partnerName}
          onClose={() => setReviewTarget(null)}
          onSubmitted={(requestId) => {
            setReviewedIds((prev) =>
              prev.includes(String(requestId)) ? prev : [...prev, String(requestId)]
            );
            setReviewTarget(null);
          }}
        />
      )}
    </div>
  );
}
