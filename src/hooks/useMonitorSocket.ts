import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { config } from '../config/env';
import { useAppStore } from '../store/useAppStore';
import { dashboardService, mapLiveTransaction, type LiveTransaction } from '../services/dashboardService';
import { mapAlertResolvedEvent, type AlertResolvedEvent } from '../services/alertService';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface LiveEvent {
  key: string;
  kind: 'new' | 'rolledback';
  tx: LiveTransaction;
  receivedAt: number;
}

export interface LiveAlert {
  key: string;
  alertId?: string;
  transactionId?: string;
  type?: string;
  amount?: string;
  accountNumber?: string;
  customerName?: string;
  reason: string;
  severity?: string;
  receivedAt: number;
}

export interface AccountEvent {
  key: string;
  kind: 'frozen' | 'unfrozen';
  accountId?: string;
  accountNumber?: string;
  customerId?: string;
  customerName?: string;
  status: string;
  reason?: string;
  byManagerId?: string;
  receivedAt: number;
}

const MAX_ITEMS = 100;

// Every server event that also lands in the persistent notification inbox.
// A tick of this set bumps `eventSignal` so the notification bell refetches.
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

const asRecord = (value: unknown): Record<string, unknown> | undefined => (
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined
);

const str = (record: Record<string, unknown>, key: string): string | undefined =>
  typeof record[key] === 'string' ? (record[key] as string) : undefined;

/**
 * Connects to the backend Socket.IO monitoring stream using the current
 * manager access token and exposes live transaction / alert / account-status
 * feeds. The stream is branch-scoped server-side and reconnects when the token
 * changes.
 */
export const useMonitorSocket = () => {
  const accessToken = useAppStore((state) => state.accessToken);
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [alerts, setAlerts] = useState<LiveAlert[]>([]);
  const [resolvedAlerts, setResolvedAlerts] = useState<AlertResolvedEvent[]>([]);
  const [accountEvents, setAccountEvents] = useState<AccountEvent[]>([]);
  // Increments on any inbox-backed event; the notification bell watches it.
  const [eventSignal, setEventSignal] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    if (!accessToken) {
      setStatus('error');
      return;
    }

    setStatus('connecting');
    let cancelled = false;
    // With no socketUrl, connects same-origin so the Vite dev server proxies
    // /socket.io to the API; set VITE_SOCKET_URL to target a deployed backend.
    const socket = config.socketUrl
      ? io(config.socketUrl, { auth: { token: accessToken } })
      : io({ auth: { token: accessToken } });
    socketRef.current = socket;

    const nextKey = () => {
      seqRef.current += 1;
      return `evt-${seqRef.current}`;
    };

    // Seed the feed with recent history so it isn't empty before the first
    // live event arrives; historical rows sit below any live ones.
    dashboardService
      .getRecentTransactions(10)
      .then((recent) => {
        if (cancelled) {
          return;
        }
        const seeded: LiveEvent[] = recent.map((tx) => ({
          key: nextKey(),
          kind: 'new',
          tx,
          receivedAt: tx.createdAt ? new Date(tx.createdAt).getTime() : Date.now(),
        }));
        setEvents((prev) => [...prev, ...seeded].slice(0, MAX_ITEMS));
      })
      .catch(() => {
        /* snapshot load handles surfacing HTTP errors */
      });

    const pushEvent = (kind: LiveEvent['kind'], payload: unknown) => {
      const tx = mapLiveTransaction(payload);
      if (!tx) {
        return;
      }
      // The rollback payload carries no status field.
      if (kind === 'rolledback' && (tx.status === 'Unknown' || !tx.status)) {
        tx.status = 'RolledBack';
      }
      setEvents((prev) => [{ key: nextKey(), kind, tx, receivedAt: Date.now() }, ...prev].slice(0, MAX_ITEMS));
    };

    const pushAccountEvent = (kind: AccountEvent['kind'], payload: unknown) => {
      const record = asRecord(payload);
      if (!record) {
        return;
      }
      setAccountEvents((prev) => [
        {
          key: nextKey(),
          kind,
          accountId: str(record, 'accountId'),
          accountNumber: str(record, 'accountNumber'),
          customerId: str(record, 'customerId'),
          customerName: str(record, 'customerName'),
          status: str(record, 'status') ?? (kind === 'frozen' ? 'Frozen' : 'Active'),
          reason: str(record, 'reason'),
          byManagerId: str(record, 'byManagerId'),
          receivedAt: Date.now(),
        },
        ...prev,
      ].slice(0, MAX_ITEMS));
    };

    socket.on('connect', () => setStatus('connected'));
    socket.on('connected', () => setStatus('connected'));
    socket.on('transaction:new', (payload: unknown) => pushEvent('new', payload));
    socket.on('transaction:rolledback', (payload: unknown) => pushEvent('rolledback', payload));
    socket.on('alert:new', (payload: unknown) => {
      const record = asRecord(payload) ?? {};
      setAlerts((prev) => [
        {
          key: nextKey(),
          alertId: str(record, 'alertId'),
          transactionId: str(record, 'transactionId'),
          type: str(record, 'type'),
          amount: str(record, 'amount'),
          accountNumber: str(record, 'accountNumber'),
          customerName: str(record, 'customerName'),
          reason: str(record, 'reason') ?? 'High-value transaction',
          severity: str(record, 'severity'),
          receivedAt: Date.now(),
        },
        ...prev,
      ].slice(0, MAX_ITEMS));
    });
    socket.on('alert:resolved', (payload: unknown) => {
      const event = mapAlertResolvedEvent(payload);
      if (!event) {
        return;
      }
      setResolvedAlerts((prev) => [event, ...prev].slice(0, MAX_ITEMS));
      // Drop the resolved alert from the live (unresolved) bell feed.
      setAlerts((prev) => prev.filter((alert) => alert.alertId !== event.alertId));
    });
    socket.on('account:frozen', (payload: unknown) => pushAccountEvent('frozen', payload));
    socket.on('account:unfrozen', (payload: unknown) => pushAccountEvent('unfrozen', payload));
    socket.on('disconnect', () => setStatus('disconnected'));
    socket.on('connect_error', () => setStatus('error'));
    // Bump the notification signal on any inbox-backed event (covers types the
    // typed handlers above don't track, e.g. customer:registered / support:*).
    socket.onAny((event: string) => {
      if (NOTIFICATION_EVENTS.has(event)) {
        setEventSignal((n) => n + 1);
      }
    });

    return () => {
      cancelled = true;
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [accessToken]);

  const reconnect = () => {
    socketRef.current?.connect();
  };

  return { status, events, alerts, resolvedAlerts, accountEvents, eventSignal, reconnect };
};
