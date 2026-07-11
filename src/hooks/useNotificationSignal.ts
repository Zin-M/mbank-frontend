import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { config } from '../config/env';
import { useAppStore } from '../store/useAppStore';

// Server events that persist to the notification inbox and should bump the bell.
const NOTIFICATION_EVENTS = new Set([
  'transaction:new',
  'transaction:rolledback',
  'alert:new',
  'alert:resolved',
  'account:frozen',
  'account:unfrozen',
  'customer:registered',
  'support:ticket:new',
  'support:message:new',
]);

/**
 * Opens a Socket.IO connection scoped to the current access token and returns a
 * counter that increments on any inbox-backed event. Used by the customer
 * portal's notification bell, which has no shared MonitorProvider socket.
 */
export const useNotificationSignal = (): number => {
  const accessToken = useAppStore((state) => state.accessToken);
  const [signal, setSignal] = useState(0);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const socket = config.socketUrl
      ? io(config.socketUrl, { auth: { token: accessToken } })
      : io({ auth: { token: accessToken } });

    socket.onAny((event: string) => {
      if (NOTIFICATION_EVENTS.has(event)) {
        setSignal((n) => n + 1);
      }
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [accessToken]);

  return signal;
};
