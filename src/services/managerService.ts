import api from './api';
import type { ApiResponse } from './authService';
import { branchService } from './branchService';
import {
  normalizeListResponse,
  pickBoolean,
  pickString,
  shouldTryNextEndpoint,
  type ApiListResult,
} from './apiResponseUtils';

// ---------- Types ----------

export interface Manager {
  id: string;
  fullName: string;
  email: string;
  role: 'Admin' | 'Branch_Manager';
  isActive: boolean;
  branchId: string;
  createdAt?: string;
  updatedAt?: string;
}

// Branch is owned by branchService — re-exported here for existing consumers.
export type { Branch } from './branchService';

export interface CreateManagerInput {
  branchId: string;
  role: 'Admin' | 'Branch_Manager';
  fullName: string;
  email: string;
  password?: string; // required on create
}

export interface UpdateManagerInput {
  branchId?: string;
  role?: 'Admin' | 'Branch_Manager';
  fullName?: string;
  email?: string;
  password?: string;
  isActive?: boolean;
}

export type ManagerListParams = {
  current?: number;
  pageSize?: number;
  fullName?: string;
  email?: string;
  role?: string;
};

const mapManager = (item: unknown): Manager | undefined => {
  if (typeof item !== 'object' || item === null) {
    return undefined;
  }

  const record = item as Record<string, unknown>;
  const id = pickString(record, ['id', 'managerId', '_id']);
  const fullName = pickString(record, ['fullName', 'name']);
  const email = pickString(record, ['email']);
  const role = pickString(record, ['role']);
  const branchId = pickString(record, ['branchId']);

  if (!id || !fullName || !email || (role !== 'Admin' && role !== 'Branch_Manager')) {
    return undefined;
  }

  return {
    id,
    fullName,
    email,
    role,
    branchId: branchId ?? '',
    isActive: pickBoolean(record, ['isActive', 'active']) ?? true,
    createdAt: pickString(record, ['createdAt']),
    updatedAt: pickString(record, ['updatedAt']),
  };
};

const getFirstAvailableList = async <T>(
  paths: string[],
  mapItem: (item: unknown) => T | undefined,
  params?: Record<string, unknown>,
): Promise<ApiListResult<T>> => {
  let lastError: unknown;

  for (const path of paths) {
    try {
      const response = await api.get<unknown>(path, { params });
      return normalizeListResponse(response.data, mapItem);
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

export const managerService = {
  /**
   * Fetch all branches for the dropdown. Delegates to branchService so the
   * mapping logic lives in one place.
   */
  getBranches() {
    return branchService.getBranches();
  },

  /**
   * Fetch all managers.
   */
  getManagers(params?: ManagerListParams): Promise<ApiListResult<Manager>> {
    return getFirstAvailableList(
      ['/manager/managers', '/managers'],
      mapManager,
      params,
    );
  },

  /**
   * Create a new manager (Admin only).
   */
  createManager(data: CreateManagerInput) {
    return api.post<ApiResponse<unknown>>('/manager/create', data);
  },

  /**
   * Update a manager account (Admin only).
   */
  updateManager(managerId: string, data: UpdateManagerInput) {
    return api.patch<ApiResponse<unknown>>(`/manager/managers/${managerId}`, data);
  },

  /**
   * Delete a manager account (Admin only).
   */
  deleteManager(managerId: string) {
    return api.delete<ApiResponse<unknown>>(`/manager/managers/${managerId}`);
  },
};
