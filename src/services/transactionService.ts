import axios from 'axios';
import api from './api';
import {
  ApiError,
  normalizeItemResponse,
  normalizeListResponse,
  pickBoolean,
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

// One dimension (amount or count) of the customer's daily outbound limit.
// `limit`/`remaining` are null when that dimension is unlimited.
export interface DailyLimitDimension {
  limit: number | null;
  used: number;
  remaining: number | null;
}

export interface AccountLimits {
  account: Account;
  tier?: {
    id: string;
    name: string;
    requiresStepUpAuth: boolean;
  };
  amount: DailyLimitDimension;
  count: DailyLimitDimension;
  // Global single-transaction cap; null = no cap.
  perTransactionCap: number | null;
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

// Step-up authentication (tier soft limits): the backend answers 428 when a
// transfer/withdrawal exceeds the tier's daily limit and emails a 6-digit OTP.
// The retry must reuse the SAME Idempotency-Key with the same body + stepUpOtp.
export interface TransactionRequestOptions {
  // Reuse the key from the original attempt when retrying with an OTP.
  idempotencyKey?: string;
  stepUpOtp?: string;
}

export const createIdempotencyKey = (): string => crypto.randomUUID();

export const isStepUpRequired = (error: unknown): boolean =>
  axios.isAxiosError(error) && error.response?.status === 428;

const stepUpErrorText = (error: unknown): string => {
  if (!axios.isAxiosError(error) || error.response?.status !== 401) {
    return '';
  }
  const data = error.response.data as { error?: unknown } | undefined;
  return typeof data?.error === 'string' ? data.error : '';
};

// 401 "Invalid step-up OTP" → wrong code, let the user retype.
export const isStepUpOtpInvalid = (error: unknown): boolean =>
  /otp/i.test(stepUpErrorText(error)) && !/expired/i.test(stepUpErrorText(error));

// 401 "…has expired…" → repeat the request WITHOUT stepUpOtp for a fresh 428.
export const isStepUpOtpExpired = (error: unknown): boolean =>
  /otp/i.test(stepUpErrorText(error)) && /expired/i.test(stepUpErrorText(error));

// Deposit/withdraw/transfer require a unique Idempotency-Key header so the
// backend can safely dedupe retries of the same submission.
const withIdempotencyKey = (options?: TransactionRequestOptions) => ({
  headers: { 'Idempotency-Key': options?.idempotencyKey ?? createIdempotencyKey() },
});

// Only attach stepUpOtp when present (it must be exactly 6 digits when sent).
const withStepUpOtp = (body: Record<string, unknown>, options?: TransactionRequestOptions) =>
  options?.stepUpOtp ? { ...body, stepUpOtp: options.stepUpOtp } : body;

// null when the field is null/absent (unlimited); otherwise the parsed number.
const numberOrNull = (record: Record<string, unknown>, key: string): number | null => {
  if (record[key] === null || record[key] === undefined) {
    return null;
  }
  return pickNumber(record, [key]) ?? null;
};

const parseDimension = (raw: unknown): DailyLimitDimension => {
  const record = isRecord(raw) ? raw : {};
  return {
    limit: numberOrNull(record, 'limit'),
    used: pickNumber(record, ['used']) ?? 0,
    remaining: numberOrNull(record, 'remaining'),
  };
};

export const transactionService = {
  async getAccount(): Promise<Account | undefined> {
    const response = await api.get<unknown>('/transactions/account');
    return normalizeItemResponse(response.data, mapAccount);
  },

  // Current tier + effective daily outbound limits (withdrawals + outgoing
  // transfers), with today's used/remaining.
  async getLimits(): Promise<AccountLimits | undefined> {
    const response = await api.get<unknown>('/transactions/limits');
    const payload =
      isRecord(response.data) && isRecord(response.data.data)
        ? response.data.data
        : response.data;
    if (!isRecord(payload)) {
      return undefined;
    }

    const account = isRecord(payload.account) ? payload.account : {};
    const tier = isRecord(payload.tier) ? payload.tier : undefined;
    const daily = isRecord(payload.dailyLimits) ? payload.dailyLimits : {};

    return {
      account: {
        accountNumber: pickString(account, ['accountNumber', 'account_number', 'number']) ?? '',
        balance: pickNumber(account, ['balance', 'availableBalance']) ?? 0,
        status: pickString(account, ['status']) ?? 'Unknown',
      },
      tier: tier
        ? {
            id: pickString(tier, ['id', 'tierId', '_id']) ?? '',
            name: pickString(tier, ['name', 'title']) ?? 'Unknown',
            requiresStepUpAuth: pickBoolean(tier, ['requiresStepUpAuth']) ?? false,
          }
        : undefined,
      amount: parseDimension(daily.amount),
      count: parseDimension(daily.count),
      perTransactionCap: numberOrNull(payload, 'perTransactionCap'),
    };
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

  async withdraw(amount: number, options?: TransactionRequestOptions): Promise<TransactionResult> {
    const response = await api.post<unknown>(
      '/transactions/withdraw',
      withStepUpOtp({ amount }, options),
      withIdempotencyKey(options),
    );
    return parseTransactionResult(response.data, response.status === 200);
  },

  async transfer(
    toAccountNumber: string,
    amount: number,
    options?: TransactionRequestOptions,
  ): Promise<TransactionResult> {
    const response = await api.post<unknown>(
      '/transactions/transfer',
      withStepUpOtp({ toAccountNumber, amount }, options),
      withIdempotencyKey(options),
    );
    return parseTransactionResult(response.data, response.status === 200);
  },
};
