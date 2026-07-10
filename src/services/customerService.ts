import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeItemResponse,
  normalizeListResponse,
  pickBoolean,
  pickNumber,
  pickString,
  shouldTryNextEndpoint,
  type ApiListResult,
} from './apiResponseUtils';

export interface Customer {
  id: string;
  fullName: string;
  email: string;
  status?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerDetail extends Customer {
  accountNumber?: string;
  balance?: number;
  tierName?: string;
  branchName?: string;
}

export interface CreateCustomerInput {
  fullName: string;
  email: string;
  password: string;
  status?: string;
  isActive?: boolean;
}

export interface UpdateCustomerInput {
  fullName?: string;
  email?: string;
  password?: string;
  status?: string;
  isActive?: boolean;
}

export type CustomerListParams = {
  current?: number;
  pageSize?: number;
  fullName?: string;
  email?: string;
  status?: string;
  isActive?: boolean;
};

// Realtime payload for `customer:registered`, emitted to managers when a new
// customer signs up and needs approval.
export interface CustomerRegisteredEvent {
  customerId?: string;
  fullName?: string;
  email?: string;
}

type RequestMethod = 'post' | 'patch' | 'delete';

const customerListPaths = ['/manager/customers', '/customers'];

const getCustomerPathCandidates = (customerId: string) => [
  `/manager/customers/${customerId}`,
  `/customers/${customerId}`,
];

const getApprovePathCandidates = (customerId: string) => [
  `/manager/customers/${customerId}/approve`,
  `/customers/${customerId}/approve`,
];

const getRejectPathCandidates = (customerId: string) => [
  `/manager/customers/${customerId}/reject`,
  `/customers/${customerId}/reject`,
];

const mapCustomer = (item: unknown): Customer | undefined => {
  if (typeof item !== 'object' || item === null) {
    return undefined;
  }

  const record = item as Record<string, unknown>;
  const id = pickString(record, ['id', 'customerId', '_id']);
  const fullName = pickString(record, ['fullName', 'name']);
  const email = pickString(record, ['email']);

  if (!id || !fullName || !email) {
    return undefined;
  }

  return {
    id,
    fullName,
    email,
    status: pickString(record, ['status']),
    isActive: pickBoolean(record, ['isActive', 'active']),
    createdAt: pickString(record, ['createdAt']),
    updatedAt: pickString(record, ['updatedAt']),
  };
};

const asRecord = (value: unknown): Record<string, unknown> | undefined => (
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined
);

// The detail endpoint enriches the customer with account/tier/branch context,
// which may arrive flat or nested — probe both tolerantly.
const mapCustomerDetail = (item: unknown): CustomerDetail | undefined => {
  const base = mapCustomer(item);
  const record = asRecord(item);
  if (!base || !record) {
    return base as CustomerDetail | undefined;
  }

  const account = asRecord(record.account);
  const tier = asRecord(record.tier);
  const branch = asRecord(record.branch);

  return {
    ...base,
    accountNumber:
      pickString(record, ['accountNumber', 'account_number'])
      ?? (account ? pickString(account, ['accountNumber', 'account_number', 'number']) : undefined),
    balance:
      pickNumber(record, ['balance', 'availableBalance'])
      ?? (account ? pickNumber(account, ['balance', 'availableBalance']) : undefined),
    tierName:
      pickString(record, ['tierName'])
      ?? (tier ? pickString(tier, ['name', 'title']) : undefined),
    branchName:
      pickString(record, ['branchName'])
      ?? (branch ? pickString(branch, ['name', 'title']) : undefined),
  };
};

export const mapCustomerRegisteredEvent = (payload: unknown): CustomerRegisteredEvent | undefined => {
  const record = asRecord(payload);
  if (!record) {
    return undefined;
  }

  const customer = asRecord(record.customer) ?? record;

  return {
    customerId: pickString(record, ['customerId', 'id']) ?? pickString(customer, ['id', 'customerId', '_id']),
    fullName: pickString(customer, ['fullName', 'name']),
    email: pickString(customer, ['email']),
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

const sendToFirstAvailableEndpoint = async <T>(
  method: RequestMethod,
  paths: string[],
  data?: unknown,
): Promise<T | undefined> => {
  let lastError: unknown;

  for (const path of paths) {
    try {
      const response = method === 'delete'
        ? await api.delete<ApiResponse<unknown>>(path)
        : await api[method]<ApiResponse<unknown>>(path, data);

      return normalizeItemResponse(response.data, mapCustomer) as T | undefined;
    } catch (error) {
      lastError = error;

      if (!shouldTryNextEndpoint(error)) {
        throw error;
      }
    }
  }

  throw lastError;
};

export const customerService = {
  listCustomers(params?: CustomerListParams): Promise<ApiListResult<Customer>> {
    return getFirstAvailableList(customerListPaths, mapCustomer, params);
  },

  // Pending registrations awaiting manager approval — same list endpoint as
  // Manage Customers, just filtered to the Pending_Approval status.
  listPendingCustomers(params?: CustomerListParams): Promise<ApiListResult<Customer>> {
    return getFirstAvailableList(customerListPaths, mapCustomer, {
      ...params,
      status: 'Pending_Approval',
    });
  },

  // Approve a pending registration. Try the dedicated action endpoint first,
  // then fall back to a status update if the backend has no action route.
  async approveCustomer(customerId: string): Promise<Customer | undefined> {
    try {
      return await sendToFirstAvailableEndpoint<Customer>('post', getApprovePathCandidates(customerId));
    } catch (error) {
      if (!shouldTryNextEndpoint(error)) {
        throw error;
      }

      return sendToFirstAvailableEndpoint<Customer>('patch', getCustomerPathCandidates(customerId), {
        status: 'Active',
        isActive: true,
      });
    }
  },

  async rejectCustomer(customerId: string, reason?: string): Promise<Customer | undefined> {
    try {
      return await sendToFirstAvailableEndpoint<Customer>(
        'post',
        getRejectPathCandidates(customerId),
        reason ? { reason } : undefined,
      );
    } catch (error) {
      if (!shouldTryNextEndpoint(error)) {
        throw error;
      }

      return sendToFirstAvailableEndpoint<Customer>('patch', getCustomerPathCandidates(customerId), {
        status: 'Rejected',
        isActive: false,
      });
    }
  },

  async getCustomer(customerId: string): Promise<CustomerDetail | undefined> {
    const response = await api.get<unknown>(`/manager/customers/${customerId}`);
    return normalizeItemResponse(response.data, mapCustomerDetail);
  },

  createCustomer(data: CreateCustomerInput) {
    return sendToFirstAvailableEndpoint<Customer>('post', customerListPaths, data);
  },

  updateCustomer(customerId: string, data: UpdateCustomerInput) {
    return sendToFirstAvailableEndpoint<Customer>('patch', getCustomerPathCandidates(customerId), data);
  },

  deleteCustomer(customerId: string) {
    return sendToFirstAvailableEndpoint<Customer>('delete', getCustomerPathCandidates(customerId));
  },
};
