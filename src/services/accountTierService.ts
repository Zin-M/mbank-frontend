import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeListResponse,
  pickBoolean,
  pickNumber,
  pickString,
  type ApiListResult,
} from './apiResponseUtils';

// ---------- Types ----------

export interface AccountTier {
  id: string;
  name: string;
  // 0 means "fall back to the global default".
  maxDailyAmount?: number;
  maxDailyCount?: number;
  requiresStepUpAuth?: boolean;
  qualifyingDepositVolume?: number;
  qualifyingAccountDays?: number;
  qualifyingTxCount?: number;
  createdAt?: string;
}

export interface CreateAccountTierInput {
  name: string;
  maxDailyAmount?: number;
  maxDailyCount?: number;
  requiresStepUpAuth?: boolean;
  qualifyingDepositVolume?: number;
  qualifyingAccountDays?: number;
  qualifyingTxCount?: number;
}

export type UpdateAccountTierInput = Partial<CreateAccountTierInput>;

export type AccountTierListParams = {
  page?: number;
  limit?: number;
  // Case-insensitive match on tier name.
  search?: string;
};

// ---------- Mapping ----------

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

export const mapAccountTier = (item: unknown): AccountTier | undefined => {
  const record = asRecord(item);
  if (!record) {
    return undefined;
  }

  const id = pickString(record, ['id', 'tierId', '_id']);
  const name = pickString(record, ['name', 'title']);
  if (!id || !name) {
    return undefined;
  }

  return {
    id,
    name,
    maxDailyAmount: pickNumber(record, ['maxDailyAmount']),
    maxDailyCount: pickNumber(record, ['maxDailyCount']),
    requiresStepUpAuth: pickBoolean(record, ['requiresStepUpAuth']),
    qualifyingDepositVolume: pickNumber(record, ['qualifyingDepositVolume']),
    qualifyingAccountDays: pickNumber(record, ['qualifyingAccountDays']),
    qualifyingTxCount: pickNumber(record, ['qualifyingTxCount']),
    createdAt: pickString(record, ['createdAt']),
  };
};

// ---------- API Calls ----------

export const accountTierService = {
  /**
   * List account tiers (paginated).
   */
  async listTiers(params?: AccountTierListParams): Promise<ApiListResult<AccountTier>> {
    const response = await api.get<unknown>('/manager/account-tiers', { params });
    return normalizeListResponse(response.data, mapAccountTier);
  },

  /**
   * Fetch all tiers for dropdowns (single page, generous limit).
   */
  async getTiers(): Promise<AccountTier[]> {
    const result = await accountTierService.listTiers({ page: 1, limit: 100 });
    return result.data;
  },

  /**
   * Create a new account tier (Admin only).
   */
  createTier(data: CreateAccountTierInput) {
    return api.post<ApiResponse<unknown>>('/manager/account-tiers', data);
  },

  /**
   * Update an account tier (Admin only).
   */
  updateTier(tierId: string, data: UpdateAccountTierInput) {
    return api.patch<ApiResponse<unknown>>(`/manager/account-tiers/${tierId}`, data);
  },

  /**
   * Delete an account tier (Admin only).
   */
  deleteTier(tierId: string) {
    return api.delete<ApiResponse<unknown>>(`/manager/account-tiers/${tierId}`);
  },
};
