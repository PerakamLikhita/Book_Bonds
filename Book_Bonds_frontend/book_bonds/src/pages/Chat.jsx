import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('') || 'BB'
  );
}

function formatTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

export default function Chat() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    socket,
    connected,
    onlineUsers,
    refreshCounts,
    setActiveConversationId,
  } = useSocket();
  const toast = useToast();

  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);

  const bottomRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/chat/conversations');
      setConversations(res.data.conversations || []);
    } catch {
      toast.error('Could not load conversations.');
    } finally {
      setLoadingList(false);
    }
  }, [toast]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    setActiveConversationId(conversationId || null);
    return () => setActiveConversationId(null);
  }, [conversationId, setActiveConversationId]);

  useEffect(() => {
    if (!conversationId) {
      setActiveConv(null);
      setMessages([]);
      setOtherTyping(false);
      return;
    }

    let active = true;
    setLoadingMessages(true);
    setOtherTyping(false);

    api
      .get(`/chat/conversations/${conversationId}/messages`)
      .then((res) => {
        if (!active) return;
        setActiveConv(res.data.conversation);
        setMessages(res.data.messages || []);
        setConversations((prev) =>
          prev.map((c) => (c._id === conversationId ? { ...c, unreadCount: 0 } : c))
        );
        refreshCounts();
      })
      .catch((err) => {
        if (!active) return;
        toast.error(err.response?.data?.message || 'Conversation unavailable.');
        navigate('/chat', { replace: true });
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [conversationId, navigate, refreshCounts, toast]);

  // Join Socket.IO room for active conversation
  useEffect(() => {
    if (!socket || !conversationId) return undefined;

    socket.emit('conversation:join', conversationId);
    socket.emit('message:read', { conversationId });

    const onNewMessage = (msg) => {
      if (String(msg.conversation) !== String(conversationId)) return;
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]));
      if (String(msg.sender?._id || msg.sender) !== String(user?._id)) {
        socket.emit('message:read', { conversationId });
      }
    };

    const onTypingUpdate = ({ conversationId: targetId, userId: typerId, isTyping }) => {
      if (String(targetId) === String(conversationId) && String(typerId) !== String(user?._id)) {
        setOtherTyping(Boolean(isTyping));
      }
    };

    const onConversationRead = ({ conversationId: targetId, userId: readerId }) => {
      if (String(targetId) !== String(conversationId)) return;
      setMessages((prev) =>
        prev.map((m) =>
          (m.readBy || []).includes(readerId)
            ? m
            : { ...m, readBy: [...(m.readBy || []), readerId] }
        )
      );
    };

    socket.on('message:new', onNewMessage);
    socket.on('typing:update', onTypingUpdate);
    socket.on('conversation:read', onConversationRead);

    return () => {
      socket.emit('conversation:leave', conversationId);
      socket.off('message:new', onNewMessage);
      socket.off('typing:update', onTypingUpdate);
      socket.off('conversation:read', onConversationRead);
    };
  }, [socket, conversationId, user?._id]);

  // Keep conversation list preview & unread count fresh
  useEffect(() => {
    if (!socket) return undefined;

    const onConvUpdated = (payload) => {
      if (!payload?.conversationId) return;
      setConversations((prev) => {
        const exists = prev.some((c) => c._id === payload.conversationId);
        if (!exists) {
          loadConversations();
          return prev;
        }
        return prev
          .map((c) =>
            c._id === payload.conversationId
              ? {
                  ...c,
                  ...(payload.lastMessageText !== undefined
                    ? { lastMessageText: payload.lastMessageText }
                    : {}),
                  ...(payload.lastMessageAt ? { lastMessageAt: payload.lastMessageAt } : {}),
                  ...(payload.unreadCount !== undefined
                    ? {
                        unreadCount:
                          payload.conversationId === conversationId ? 0 : payload.unreadCount,
                      }
                    : {}),
                }
              : c
          )
          .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
      });
    };

    socket.on('conversation:updated', onConvUpdated);
    return () => socket.off('conversation:updated', onConvUpdated);
  }, [socket, conversationId, loadConversations]);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, otherTyping]);

  const emitTyping = (nextDraft) => {
    setDraft(nextDraft);
    if (!socket || !conversationId) return;

    socket.emit('typing:start', { conversationId });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', { conversationId });
    }, 1200);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const cleanText = draft.trim();
    if (!cleanText || !conversationId || sending) return;

    setSending(true);
    setDraft('');
    if (socket && conversationId) {
      socket.emit('typing:stop', { conversationId });
    }

    if (socket && connected) {
      socket.emit('message:send', { conversationId, text: cleanText }, (ack) => {
        setSending(false);
        if (!ack?.ok) {
          setDraft(cleanText);
          toast.error(ack?.error || 'Could not send message.');
          return;
        }
        setMessages((prev) =>
          prev.some((m) => m._id === ack.message._id) ? prev : [...prev, ack.message]
        );
      });
    } else {
      try {
        const res = await api.post(`/chat/conversations/${conversationId}/messages`, {
          text: cleanText,
        });
        setMessages((prev) =>
          prev.some((m) => m._id === res.data.message._id) ? prev : [...prev, res.data.message]
        );
        loadConversations();
      } catch (err) {
        setDraft(cleanText);
        toast.error(err.response?.data?.message || 'Could not send message.');
      } finally {
        setSending(false);
      }
    }
  };

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.otherUser?.name?.toLowerCase().includes(q) ||
        c.book?.title?.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const otherOnline = activeConv?.otherUser?._id
    ? onlineUsers.includes(String(activeConv.otherUser._id))
    : false;

  return (
    <div className="flex min-h-screen flex-col bg-parchment">
      <Navbar />

      <main className="mx-auto flex w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
        <div className="bb-card grid h-[calc(100vh-8.5rem)] min-h-[500px] w-full grid-cols-1 overflow-hidden md:grid-cols-12">
          {/* Left conversation list */}
          <aside
            className={`flex flex-col border-r border-sand bg-ivory md:col-span-4 ${
              conversationId ? 'hidden md:flex' : 'flex'
            }`}
          >
            <div className="border-b border-sand p-4">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl font-semibold text-espresso">Messages</h1>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    connected
                      ? 'bg-pine-soft text-pine'
                      : 'bg-linen text-stone'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      connected ? 'bg-pine' : 'bg-stone/50'
                    }`}
                  />
                  {connected ? 'Live' : 'Offline'}
                </span>
              </div>
              <input
                type="search"
                placeholder="Search readers or books..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bb-input mt-3 py-2 text-xs"
              />
            </div>

            <div className="flex-1 overflow-y-auto">
              {loadingList ? (
                <p className="p-6 text-center text-xs text-stone">Loading conversations...</p>
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="font-display text-lg font-semibold text-espresso">
                    No messages yet
                  </p>
                  <p className="mt-1 text-xs text-stone">
                    Open any book listing or request and click &ldquo;Message&rdquo; to start
                    chatting.
                  </p>
                  <Link to="/explore" className="bb-btn-primary mt-4 px-4 py-2 text-xs">
                    Explore books
                  </Link>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const selected = conv._id === conversationId;
                  const isOnline = conv.otherUser?._id
                    ? onlineUsers.includes(String(conv.otherUser._id))
                    : false;

                  return (
                    <Link
                      key={conv._id}
                      to={`/chat/${conv._id}`}
                      className={`flex items-start gap-3 border-b border-sand/60 px-4 py-3.5 transition ${
                        selected ? 'bg-pine-soft/70' : 'hover:bg-parchment/80'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-pine text-xs font-semibold text-ivory">
                          {getInitials(conv.otherUser?.name)}
                        </span>
                        {isOnline && (
                          <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-ivory bg-[#3D9A6A]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-espresso">
                            {conv.otherUser?.name || 'Reader'}
                          </p>
                          <span className="shrink-0 text-[10px] text-stone">
                            {formatTime(conv.lastMessageAt)}
                          </span>
                        </div>
                        {conv.book?.title && (
                          <p className="truncate text-[11px] font-medium text-terracotta-dark">
                            {conv.book.title}
                          </p>
                        )}
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="truncate text-xs text-stone">
                            {conv.lastMessageText || 'Say hello to get started'}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="shrink-0 rounded-full bg-terracotta px-1.5 py-0.5 text-[10px] font-bold leading-none text-ivory">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right active thread */}
          <section
            className={`flex flex-col bg-parchment/45 md:col-span-8 ${
              conversationId ? 'flex' : 'hidden md:flex'
            }`}
          >
            {!conversationId ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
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
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <h2 className="mt-4 font-display text-2xl font-semibold text-espresso">
                  Pick a conversation
                </h2>
                <p className="mt-1.5 max-w-sm text-sm text-stone">
                  Coordinate pickup times, ask about book condition, or discuss swap details in
                  real time.
                </p>
              </div>
            ) : loadingMessages ? (
              <div className="flex flex-1 items-center justify-center text-sm text-stone">
                Loading messages...
              </div>
            ) : (
              <>
                {/* Thread header */}
                <div className="flex items-center justify-between gap-3 border-b border-sand bg-ivory px-4 py-3 sm:px-5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Link
                      to="/chat"
                      className="rounded-lg border border-sand px-2 py-1 text-xs font-semibold text-stone md:hidden"
                    >
                      ←
                    </Link>
                    <div className="relative shrink-0">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pine text-xs font-semibold text-ivory">
                        {getInitials(activeConv?.otherUser?.name)}
                      </span>
                      {otherOnline && (
                        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-ivory bg-[#3D9A6A]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-espresso">
                        {activeConv?.otherUser?.name || 'Reader'}
                      </p>
                      <p className="text-[11px] text-stone">
                        {otherTyping
                          ? 'Typing...'
                          : otherOnline
                          ? 'Online now'
                          : activeConv?.otherUser?.department || 'Member'}
                      </p>
                    </div>
                  </div>

                  {activeConv?.book && (
                    <Link
                      to={`/books/${activeConv.book._id}`}
                      className="hidden max-w-[220px] truncate rounded-xl border border-sand bg-parchment px-3 py-1.5 text-xs font-semibold text-pine transition hover:border-pine/40 sm:block"
                    >
                      {activeConv.book.title} →
                    </Link>
                  )}
                </div>

                {/* Messages scroll area */}
                <div className="flex-1 space-y-3 overflow-y-auto px-4 py-5 sm:px-6">
                  {messages.length === 0 ? (
                    <div className="py-12 text-center text-xs text-stone">
                      No messages yet. Start the conversation below!
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = String(msg.sender?._id || msg.sender) === String(user?._id);
                      const isReadByOther =
                        isMine &&
                        activeConv?.otherUser?._id &&
                        (msg.readBy || []).some(
                          (readerId) => String(readerId) === String(activeConv.otherUser._id)
                        );

                      return (
                        <div
                          key={msg._id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[70%] ${
                              isMine
                                ? 'rounded-br-sm bg-pine text-ivory'
                                : 'rounded-bl-sm border border-sand bg-ivory text-espresso'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words leading-relaxed">
                              {msg.text}
                            </p>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1.5 text-[10px] ${
                                isMine ? 'text-ivory/70' : 'text-stone'
                              }`}
                            >
                              <span>{formatTime(msg.createdAt)}</span>
                              {isMine && <span>{isReadByOther ? '· Read' : '· Sent'}</span>}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}

                  {otherTyping && (
                    <div className="flex justify-start">
                      <div className="rounded-2xl rounded-bl-sm border border-sand bg-ivory px-4 py-2 text-xs italic text-stone">
                        {activeConv?.otherUser?.name?.split(' ')[0] || 'Reader'} is typing...
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSend}
                  className="flex items-center gap-2.5 border-t border-sand bg-ivory px-4 py-3 sm:px-5"
                >
                  <input
                    type="text"
                    placeholder="Write a message..."
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => emitTyping(e.target.value)}
                    className="bb-input flex-1 py-2.5"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className="bb-btn-primary px-5 py-2.5"
                  >
                    {sending ? '...' : 'Send'}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
