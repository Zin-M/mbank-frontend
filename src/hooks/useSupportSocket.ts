import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { config } from '../config/env';
import { useAppStore } from '../store/useAppStore';
import {
  mapMessageEvent,
  mapTicketEvent,
  type SupportMessageEvent,
  type SupportTicketEvent,
} from '../services/supportService';
import type { ConnectionStatus } from './useMonitorSocket';

export type { ConnectionStatus } from './useMonitorSocket';

interface SupportSocketHandlers {
  /** A customer opened a new ticket (delivered to branch staff + admins). */
  onTicketNew?: (event: SupportTicketEvent) => void;
  /** A new reply landed on a ticket the current user participates in. */
  onMessageNew?: (event: SupportMessageEvent) => void;
}

/**
 * Opens a Socket.IO connection scoped to the current access token and forwards
 * the support real-time events to the supplied handlers. The server routes
 * events by room (branch staff for `support:ticket:new`, the owning customer or
 * branch staff for `support:message:new`), so this hook works for both the
 * customer portal and the manager console. Handlers are read through a ref so
 * updating them does not tear down and reopen the socket.
 */
export const useSupportSocket = (handlers: SupportSocketHandlers) => {
  const accessToken = useAppStore((state) => state.accessToken);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!accessToken) {
      setStatus('error');
      return;
    }

    setStatus('connecting');
    // With no socketUrl, connects same-origin so the Vite dev server proxies
    // /socket.io to the API; set VITE_SOCKET_URL to target a deployed backend.
    const socket = config.socketUrl
      ? io(config.socketUrl, { auth: { token: accessToken } })
      : io({ auth: { token: accessToken } });
    socketRef.current = socket;

    socket.on('connect', () => setStatus('connected'));
    socket.on('connected', () => setStatus('connected'));
    socket.on('disconnect', () => setStatus('disconnected'));
    socket.on('connect_error', () => setStatus('error'));

    socket.on('support:ticket:new', (payload: unknown) => {
      const event = mapTicketEvent(payload);
      if (event) {
        handlersRef.current.onTicketNew?.(event);
      }
    });
    socket.on('support:message:new', (payload: unknown) => {
      const event = mapMessageEvent(payload);
      if (event) {
        handlersRef.current.onMessageNew?.(event);
      }
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken]);

  const reconnect = () => {
    socketRef.current?.connect();
  };

  return { status, reconnect };
};
