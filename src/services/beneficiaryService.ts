import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeListResponse,
  pickBoolean,
  pickString,
} from './apiResponseUtils';

// Saved transfer recipients (customer token required). Transfers themselves
// still go through POST /transactions/transfer with the beneficiary's
// accountNumber — this API only manages the pick-list.

export interface Beneficiary {
  id: string;
  nickname: string;
  accountNumber: string;
  // Resolved live from the target account holder.
  holderName?: string;
  // false → the target can't receive right now; grey it out in the picker.
  canReceive: boolean;
  createdAt?: string;
}

const mapBeneficiary = (item: unknown): Beneficiary | undefined => {
  if (typeof item !== 'object' || item === null) {
    return undefined;
  }

  const record = item as Record<string, unknown>;
  const id = pickString(record, ['id', 'beneficiaryId', '_id']);
  const accountNumber = pickString(record, ['accountNumber', 'account_number']);

  if (!id || !accountNumber) {
    return undefined;
  }

  return {
    id,
    accountNumber,
    nickname: pickString(record, ['nickname']) ?? accountNumber,
    holderName: pickString(record, ['holderName']),
    canReceive: pickBoolean(record, ['canReceive']) ?? true,
    createdAt: pickString(record, ['createdAt']),
  };
};

export const beneficiaryService = {
  /** Newest first, not paginated. */
  async listBeneficiaries(): Promise<Beneficiary[]> {
    const response = await api.get<unknown>('/beneficiaries');
    return normalizeListResponse(response.data, mapBeneficiary).data;
  },

  addBeneficiary(accountNumber: string, nickname: string) {
    return api.post<ApiResponse<unknown>>('/beneficiaries', { accountNumber, nickname });
  },

  renameBeneficiary(beneficiaryId: string, nickname: string) {
    return api.patch<ApiResponse<unknown>>(`/beneficiaries/${beneficiaryId}`, { nickname });
  },

  removeBeneficiary(beneficiaryId: string) {
    return api.delete<ApiResponse<unknown>>(`/beneficiaries/${beneficiaryId}`);
  },
};
