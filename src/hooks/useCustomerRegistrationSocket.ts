import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { config } from '../config/env';
import { useAppStore } from '../store/useAppStore';
import { mapCustomerRegisteredEvent, type CustomerRegisteredEvent } from '../services/customerService';
import type { ConnectionStatus } from './useMonitorSocket';

export type { ConnectionStatus } from './useMonitorSocket';

interface RegistrationSocketHandlers {
  /** A new customer signed up and is awaiting manager approval. */
  onRegistered?: (event: CustomerRegisteredEvent) => void;
}

/**
 * Opens a Socket.IO connection scoped to the current manager access token and
 * forwards `customer:registered` events to the supplied handler. Handlers are
 * read through a ref so updating them does not tear down and reopen the socket.
 */
export const useCustomerRegistrationSocket = (handlers: RegistrationSocketHandlers) => {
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

    socket.on('customer:registered', (payload: unknown) => {
      const event = mapCustomerRegisteredEvent(payload);
      if (event) {
        handlersRef.current.onRegistered?.(event);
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
