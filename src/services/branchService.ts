import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeListResponse,
  pickString,
  shouldTryNextEndpoint,
  type ApiListResult,
} from './apiResponseUtils';

// ---------- Types ----------

export interface Branch {
  id: string;
  name: string;
  address?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateBranchInput {
  name: string;
  address?: string;
}

export interface UpdateBranchInput {
  name?: string;
  address?: string;
}

export type BranchListParams = {
  page?: number;
  limit?: number;
  // Case-insensitive match on branch name or address.
  search?: string;
};

// ---------- Mapping ----------

export const mapBranch = (item: unknown): Branch | undefined => {
  if (typeof item !== 'object' || item === null) {
    return undefined;
  }

  const record = item as Record<string, unknown>;
  const id = pickString(record, ['id', 'branchId', '_id']);
  const name = pickString(record, ['name', 'branchName', 'title']);

  if (!id || !name) {
    return undefined;
  }

  return {
    id,
    name,
    address: pickString(record, ['address', 'location']),
    createdAt: pickString(record, ['createdAt']),
    updatedAt: pickString(record, ['updatedAt']),
  };
};

// Branches are served under /manager/branches; the legacy /branches path is
// kept as a fallback (probed only on 404/405) for older backends.
const branchListPaths = ['/manager/branches', '/branches'];

const getBranchList = async (
  params?: Record<string, unknown>,
): Promise<ApiListResult<Branch>> => {
  let lastError: unknown;

  for (const path of branchListPaths) {
    try {
      const response = await api.get<unknown>(path, { params });
      return normalizeListResponse(response.data, mapBranch);
    } catch (error) {
      lastError = error;

      if (!shouldTryNextEndpoint(error)) {
        throw error;
      }
    }
  }

  throw lastError;
};

// ---------- API Calls ----------

export const branchService = {
  /**
   * Fetch a page of branches for the management table.
   */
  listBranches(params?: BranchListParams): Promise<ApiListResult<Branch>> {
    return getBranchList(params);
  },

  /**
   * Fetch all branches (used for dropdowns such as the manager form).
   */
  async getBranches(): Promise<Branch[]> {
    const result = await getBranchList();
    return result.data;
  },

  /**
   * Public branch list for the customer registration page (no auth required).
   */
  async getPublicBranches(): Promise<Branch[]> {
    const response = await api.get<unknown>('/branches');
    return normalizeListResponse(response.data, mapBranch).data;
  },

  /**
   * Create a new branch (Admin only).
   */
  createBranch(data: CreateBranchInput) {
    return api.post<ApiResponse<unknown>>('/manager/branches', data);
  },

  /**
   * Update an existing branch (Admin only).
   */
  updateBranch(branchId: string, data: UpdateBranchInput) {
    return api.patch<ApiResponse<unknown>>(`/manager/branches/${branchId}`, data);
  },

  /**
   * Delete a branch (Admin only).
   */
  deleteBranch(branchId: string) {
    return api.delete<ApiResponse<unknown>>(`/manager/branches/${branchId}`);
  },
};
