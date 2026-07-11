import api from './api';
import {
  ApiError,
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

// Result of a deposit/withdraw/transfer submission. `replayed` is true when the
// backend returned the original result of a previously processed request
// (idempotent replay, HTTP 200 rather than 201).
export interface TransactionResult {
  transaction?: Transaction;
  balance?: number;
  replayed: boolean;
}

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

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

// Some failures (e.g. insufficient funds) come back with a 2xx status and a
// `{ success: false, error }` body, so axios doesn't reject. Surface those as
// errors instead of parsing them into an empty success receipt.
const assertSuccessful = (data: unknown) => {
  if (isRecord(data) && data.success === false) {
    const messageText =
      (typeof data.error === 'string' && data.error) ||
      (typeof data.message === 'string' && data.message) ||
      'Transaction failed, please try again.';
    throw new ApiError(messageText);
  }
};

// The mutation endpoints don't have a documented response schema, so parse
// defensively: the transaction may sit at the payload root or under a
// `transaction` key, and any updated balance under the root or an `account` key.
const parseTransactionResult = (data: unknown, replayed: boolean): TransactionResult => {
  assertSuccessful(data);

  const payload = isRecord(data) && 'data' in data ? data.data : data;

  const nestedTransaction =
    isRecord(payload) && isRecord(payload.transaction) ? payload.transaction : undefined;
  const transaction = mapTransaction(nestedTransaction ?? payload);

  const balanceSource =
    isRecord(payload) && isRecord(payload.account) ? payload.account : payload;
  const balance = isRecord(balanceSource)
    ? pickNumber(balanceSource, ['balance', 'newBalance', 'availableBalance'])
    : undefined;

  return { transaction, balance, replayed };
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

  async deposit(amount: number): Promise<TransactionResult> {
    const response = await api.post<unknown>(
      '/transactions/deposit',
      { amount },
      withIdempotencyKey(),
    );
    return parseTransactionResult(response.data, response.status === 200);
  },

  async withdraw(amount: number): Promise<TransactionResult> {
    const response = await api.post<unknown>(
      '/transactions/withdraw',
      { amount },
      withIdempotencyKey(),
    );
    return parseTransactionResult(response.data, response.status === 200);
  },

  async transfer(toAccountNumber: string, amount: number): Promise<TransactionResult> {
    const response = await api.post<unknown>(
      '/transactions/transfer',
      { toAccountNumber, amount },
      withIdempotencyKey(),
    );
    return parseTransactionResult(response.data, response.status === 200);
  },
};
