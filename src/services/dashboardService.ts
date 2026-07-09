import api from './api';
import { normalizeListResponse, pickNumber, pickString } from './apiResponseUtils';

// A transaction as it appears in the live monitor feed (recent-transactions
// endpoint + `transaction:new` socket events). Shapes are tolerant because the
// backend response is not schema-documented.
export interface LiveTransaction {
  id: string;
  type: string;
  amount: number;
  status: string;
  accountNumber?: string;
  customerName?: string;
  createdAt?: string;
}

const asRecord = (value: unknown): Record<string, unknown> | undefined => (
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined
);

export const mapLiveTransaction = (item: unknown): LiveTransaction | undefined => {
  const record = asRecord(item);
  if (!record) {
    return undefined;
  }

  const id = pickString(record, ['id', 'transactionId', '_id']);
  if (!id) {
    return undefined;
  }

  const account = asRecord(record.account);
  const customer = asRecord(record.customer) ?? asRecord(account?.customer);

  return {
    id,
    type: pickString(record, ['type']) ?? 'Unknown',
    amount: pickNumber(record, ['amount']) ?? 0,
    status: pickString(record, ['status']) ?? 'Unknown',
    accountNumber:
      pickString(record, ['accountNumber', 'account_number'])
      ?? (account ? pickString(account, ['accountNumber', 'account_number', 'number']) : undefined),
    customerName:
      pickString(record, ['customerName', 'fullName'])
      ?? (customer ? pickString(customer, ['fullName', 'name']) : undefined),
    // `transaction:new` and recent-transactions use `createdAt`; the
    // `transaction:rolledback` event uses `at`.
    createdAt: pickString(record, ['createdAt', 'timestamp', 'at']),
  };
};

// stats / health payloads are free-form; expose the raw `data` object and let
// the dashboard probe it tolerantly.
export type DashboardStats = Record<string, unknown>;
export type SystemHealth = Record<string, unknown>;

const unwrap = (responseData: unknown): Record<string, unknown> => {
  const record = asRecord(responseData);
  if (record && 'data' in record) {
    return asRecord(record.data) ?? {};
  }
  return record ?? {};
};

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const response = await api.get<unknown>('/manager/dashboard/stats');
    return unwrap(response.data);
  },

  async getHealth(): Promise<SystemHealth> {
    const response = await api.get<unknown>('/manager/dashboard/health');
    return unwrap(response.data);
  },

  async getRecentTransactions(limit = 10): Promise<LiveTransaction[]> {
    const response = await api.get<unknown>('/manager/dashboard/recent-transactions', {
      params: { limit },
    });
    return normalizeListResponse(response.data, mapLiveTransaction).data;
  },
};
