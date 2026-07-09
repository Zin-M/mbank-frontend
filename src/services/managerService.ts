import api from './api';
import type { ApiResponse } from './authService';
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

export interface Branch {
  id: string;
  name: string;
}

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

const mapBranch = (item: unknown): Branch | undefined => {
  if (typeof item !== 'object' || item === null) {
    return undefined;
  }

  const record = item as Record<string, unknown>;
  const id = pickString(record, ['id', 'branchId', '_id']);
  const name = pickString(record, ['name', 'branchName', 'title']);

  if (!id || !name) {
    return undefined;
  }

  return { id, name };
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
   * Fetch all branches for the dropdown.
   */
  async getBranches(): Promise<Branch[]> {
    const result = await getFirstAvailableList(
      ['/manager/branches', '/branches'],
      mapBranch,
    );

    return result.data;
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
