import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeItemResponse,
  normalizeListResponse,
  pickNumber,
  pickString,
  type ApiListResult,
} from './apiResponseUtils';

export type TransactionType = 'Deposit' | 'Withdrawal' | 'Transfer_In' | 'Transfer_Out';
export type TransactionStatus = 'Pending' | 'Completed' | 'Failed' | 'RolledBack';

export interface Account {
  accountNumber: string;
  balance: number;
  status: string;
}

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  status: string;
  referenceId?: string;
  createdAt?: string;
}

export type TransactionListParams = {
  page?: number;
  limit?: number;
  type?: TransactionType;
  status?: TransactionStatus;
};

const mapAccount = (item: unknown): Account | undefined => {
  if (typeof item !== 'object' || item === null) {
    return undefined;
  }

  const record = item as Record<string, unknown>;
  const accountNumber = pickString(record, ['accountNumber', 'account_number', 'number']);

  if (!accountNumber) {
    return undefined;
  }

  return {
    accountNumber,
    balance: pickNumber(record, ['balance', 'availableBalance']) ?? 0,
    status: pickString(record, ['status']) ?? 'Unknown',
  };
};

const mapTransaction = (item: unknown): Transaction | undefined => {
  if (typeof item !== 'object' || item === null) {
    return undefined;
  }

  const record = item as Record<string, unknown>;
  const id = pickString(record, ['id', 'transactionId', '_id']);

  if (!id) {
    return undefined;
  }

  return {
    id,
    type: pickString(record, ['type']) ?? 'Unknown',
    amount: pickNumber(record, ['amount']) ?? 0,
    status: pickString(record, ['status']) ?? 'Unknown',
    referenceId: pickString(record, ['referenceId', 'reference']),
    createdAt: pickString(record, ['createdAt', 'timestamp']),
  };
};

// Deposit/withdraw/transfer require a unique Idempotency-Key header so the
// backend can safely dedupe retries of the same submission.
const withIdempotencyKey = () => ({
  headers: { 'Idempotency-Key': crypto.randomUUID() },
});

export const transactionService = {
  async getAccount(): Promise<Account | undefined> {
    const response = await api.get<unknown>('/transactions/account');
    return normalizeItemResponse(response.data, mapAccount);
  },

  async listTransactions(params?: TransactionListParams): Promise<ApiListResult<Transaction>> {
    const response = await api.get<unknown>('/transactions', { params });
    return normalizeListResponse(response.data, mapTransaction);
  },

  async getTransaction(transactionId: string): Promise<Transaction | undefined> {
    const response = await api.get<unknown>(`/transactions/${transactionId}`);
    return normalizeItemResponse(response.data, mapTransaction);
  },

  deposit(amount: number) {
    return api.post<ApiResponse<unknown>>('/transactions/deposit', { amount }, withIdempotencyKey());
  },

  withdraw(amount: number) {
    return api.post<ApiResponse<unknown>>('/transactions/withdraw', { amount }, withIdempotencyKey());
  },

  transfer(toAccountNumber: string, amount: number) {
    return api.post<ApiResponse<unknown>>(
      '/transactions/transfer',
      { toAccountNumber, amount },
      withIdempotencyKey(),
    );
  },
};
