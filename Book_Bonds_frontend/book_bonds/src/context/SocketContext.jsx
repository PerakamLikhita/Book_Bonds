import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

const resolveSocketUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return apiUrl.replace(/\/api\/?$/, '');
};

export function SocketProvider({ children }) {
  const { token, isAuthenticated } = useAuth();
  const toast = useToast();

  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [pendingRequests, setPendingRequests] = useState(0);
  const activeConversationRef = useRef(null);

  const refreshCounts = useCallback(async () => {
    if (!localStorage.getItem('token')) return;
    try {
      const [chatRes, reqRes] = await Promise.all([
        api.get('/chat/unread-count').catch(() => null),
        api.get('/requests/summary').catch(() => null),
      ]);
      if (typeof chatRes?.data?.unreadMessages === 'number') {
        setUnreadMessages(chatRes.data.unreadMessages);
      }
      if (typeof reqRes?.data?.pendingReceived === 'number') {
        setPendingRequests(reqRes.data.pendingReceived);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  const setActiveConversationId = useCallback((id) => {
    activeConversationRef.current = id || null;
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSocket(null);
      setConnected(false);
      setOnlineUsers([]);
      setUnreadMessages(0);
      setPendingRequests(0);
      return undefined;
    }

    refreshCounts();

    const instance = io(resolveSocketUrl(), {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    setSocket(instance);

    instance.on('connect', () => {
      setConnected(true);
    });

    instance.on('disconnect', () => {
      setConnected(false);
    });

    instance.on('presence:list', ({ onlineUsers: list } = {}) => {
      if (Array.isArray(list)) setOnlineUsers(list);
    });

    instance.on('user:online', ({ userId } = {}) => {
      if (!userId) return;
      setOnlineUsers((prev) => (prev.includes(userId) ? prev : [...prev, userId]));
    });

    instance.on('user:offline', ({ userId } = {}) => {
      if (!userId) return;
      setOnlineUsers((prev) => prev.filter((id) => id !== userId));
    });

    instance.on('notification:new', ({ conversationId, senderName, preview } = {}) => {
      if (conversationId && activeConversationRef.current === conversationId) {
        return;
      }
      toast.info(`${senderName || 'New message'}: ${preview || 'Sent you a message'}`);
      refreshCounts();
    });

    instance.on('notification:request', ({ type, bookTitle, actorName, status } = {}) => {
      if (type === 'new') {
        toast.info(`${actorName || 'A reader'} sent a request for "${bookTitle || 'your book'}".`);
      } else {
        const label = status || type || 'updated';
        toast.info(`Request for "${bookTitle || 'a book'}" was ${label}.`);
      }
      refreshCounts();
    });

    instance.on('conversation:updated', () => {
      refreshCounts();
    });

    return () => {
      instance.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [isAuthenticated, token, refreshCounts, toast]);

  const value = useMemo(
    () => ({
      socket,
      connected,
      onlineUsers,
      unreadMessages,
      pendingRequests,
      refreshCounts,
      setActiveConversationId,
    }),
    [
      socket,
      connected,
      onlineUsers,
      unreadMessages,
      pendingRequests,
      refreshCounts,
      setActiveConversationId,
    ]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return ctx;
}
