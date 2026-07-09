import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeItemResponse,
  normalizeListResponse,
  pickNumber,
  pickString,
  type ApiListResult,
} from './apiResponseUtils';

export type ManagerTransactionType =
  | 'Deposit'
  | 'Withdrawal'
  | 'Transfer_In'
  | 'Transfer_Out'
  | 'Reversal_Credit'
  | 'Reversal_Debit';

export type ManagerTransactionStatus = 'Pending' | 'Completed' | 'Failed' | 'RolledBack';

export interface ManagerTransaction {
  id: string;
  type: string;
  amount: number;
  status: string;
  accountNumber?: string;
  customerName?: string;
  createdAt?: string;
}

export type ManagerTransactionListParams = {
  page?: number;
  limit?: number;
  type?: ManagerTransactionType;
  status?: ManagerTransactionStatus;
  accountNumber?: string;
  customerId?: string;
};

// The list joins in account/customer context, which may arrive flat or nested
// under `account` / `customer`, so probe a few shapes tolerantly.
const asRecord = (value: unknown): Record<string, unknown> | undefined => (
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined
);

const mapManagerTransaction = (item: unknown): ManagerTransaction | undefined => {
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
    createdAt: pickString(record, ['createdAt', 'timestamp']),
  };
};

export const managerTransactionService = {
  async listTransactions(
    params?: ManagerTransactionListParams,
  ): Promise<ApiListResult<ManagerTransaction>> {
    const response = await api.get<unknown>('/manager/transactions', { params });
    return normalizeListResponse(response.data, mapManagerTransaction);
  },

  async getTransaction(transactionId: string): Promise<ManagerTransaction | undefined> {
    const response = await api.get<unknown>(`/manager/transactions/${transactionId}`);
    return normalizeItemResponse(response.data, mapManagerTransaction);
  },

  // Reverses a completed transaction and its balance effects atomically.
  rollbackTransaction(transactionId: string) {
    return api.post<ApiResponse<unknown>>(`/manager/transactions/${transactionId}/rollback`);
  },
};
