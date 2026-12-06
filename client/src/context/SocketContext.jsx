import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [status, setStatus] = useState('connecting'); // connecting | connected | error | disconnected
  const [errorMessage, setErrorMessage] = useState('');
  const [notifications, setNotifications] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [activeEventId, setActiveEventId] = useState(null);

  useEffect(() => {
    const rawSocketUrl = (import.meta.env.VITE_SOCKET_URL || '').trim().replace(/\/+$/, '');
    const socketUrl = rawSocketUrl || undefined;
    const socket = io(socketUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
    });

    socketRef.current = socket;
    setStatus('connecting');

    socket.on('connect', () => {
      setStatus('connected');
      setErrorMessage('');
    });

    socket.on('disconnect', () => {
      setStatus('disconnected');
    });

    socket.on('connect_error', (err) => {
      setStatus('error');
      setErrorMessage(err?.message || 'Real-time connection unavailable');
    });

    socket.on('booking:notification', (notif) => {
      setNotifications((prev) => [notif, ...prev].slice(0, 20));
    });

    socket.on('chat:history', ({ messages }) => {
      if (Array.isArray(messages)) {
        setChatMessages(messages);
      }
    });

    socket.on('chat:message', (msg) => {
      setChatMessages((prev) => {
        if (prev.some((item) => item.id === msg.id)) return prev;
        return [...prev, msg].slice(-40);
      });
    });

    socket.on('socket:error', ({ message }) => {
      setErrorMessage(message || 'Socket action failed');
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?.id, user?._id]);

  const joinEventRoom = useCallback((eventId) => {
    setActiveEventId(eventId);
    socketRef.current?.emit('event:join', eventId);
  }, []);

  const leaveEventRoom = useCallback((eventId) => {
    setActiveEventId((prev) => (prev === eventId ? null : prev));
    socketRef.current?.emit('event:leave', eventId);
  }, []);

  const sendChatMessage = useCallback((text, eventId = null) => {
    if (!socketRef.current?.connected) return false;
    socketRef.current.emit('chat:send', {
      text,
      eventId,
      senderName: user?.name || 'Miami Guest',
    });
    return true;
  }, [user?.name]);

  const subscribe = useCallback((eventName, handler) => {
    const socket = socketRef.current;
    if (!socket) return () => {};
    socket.on(eventName, handler);
    return () => socket.off(eventName, handler);
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket: socketRef.current,
        status,
        errorMessage,
        notifications,
        chatMessages,
        activeEventId,
        joinEventRoom,
        leaveEventRoom,
        sendChatMessage,
        subscribe,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) {
    throw new Error('useSocket must be used inside SocketProvider');
  }
  return ctx;
}
