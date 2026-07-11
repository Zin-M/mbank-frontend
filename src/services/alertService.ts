import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeItemResponse,
  normalizeListResponse,
  pickNumber,
  pickString,
  type ApiListResult,
} from './apiResponseUtils';

// ---------- Types ----------

export type AlertType = 'High_Value_Transaction' | 'Suspicious_Activity';
export type AlertResolutionStatus = 'Open' | 'Resolved' | 'Dismissed';
export type AlertSeverity = 'high' | 'critical';

export interface SecurityAlert {
  id: string;
  alertType: string;
  severity?: string;
  amount?: number;
  reason?: string;
  transactionId?: string;
  accountNumber?: string;
  customerId?: string;
  customerName?: string;
  resolutionStatus: AlertResolutionStatus;
  note?: string;
  resolvedByManagerId?: string;
  resolvedAt?: string;
  createdAt?: string;
}

export type AlertListParams = {
  page?: number;
  limit?: number;
  resolutionStatus?: AlertResolutionStatus;
  alertType?: AlertType;
  customerId?: string;
};

export interface ResolveAlertInput {
  status: 'Resolved' | 'Dismissed';
  note?: string;
}

// Payload of the `alert:resolved` socket event.
export interface AlertResolvedEvent {
  alertId: string;
  resolutionStatus?: string;
  byManagerId?: string;
  at?: string;
}

// ---------- Mapping ----------

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

const resolutionStatuses: AlertResolutionStatus[] = ['Open', 'Resolved', 'Dismissed'];

const toResolutionStatus = (value: string | undefined): AlertResolutionStatus =>
  resolutionStatuses.includes(value as AlertResolutionStatus)
    ? (value as AlertResolutionStatus)
    : 'Open';

export const mapAlert = (item: unknown): SecurityAlert | undefined => {
  const record = asRecord(item);
  if (!record) {
    return undefined;
  }

  const id = pickString(record, ['id', 'alertId', '_id']);
  if (!id) {
    return undefined;
  }

  // Amount / account / customer are joined in and may arrive flat or nested
  // under transaction → account → customer relations, so probe each level.
  const transaction = asRecord(record.transaction);
  const account = asRecord(record.account) ?? asRecord(transaction?.account);
  const customer =
    asRecord(record.customer) ?? asRecord(account?.customer) ?? asRecord(transaction?.customer);

  return {
    id,
    alertType: pickString(record, ['alertType', 'type']) ?? 'Unknown',
    severity: pickString(record, ['severity']),
    amount:
      pickNumber(record, ['amount'])
      ?? (transaction ? pickNumber(transaction, ['amount']) : undefined),
    reason: pickString(record, ['reason']),
    transactionId:
      pickString(record, ['transactionId'])
      ?? (transaction ? pickString(transaction, ['id', '_id']) : undefined),
    accountNumber:
      pickString(record, ['accountNumber', 'account_number'])
      ?? (account ? pickString(account, ['accountNumber', 'account_number', 'number']) : undefined),
    customerId:
      pickString(record, ['customerId'])
      ?? (customer ? pickString(customer, ['id', '_id']) : undefined),
    customerName:
      pickString(record, ['customerName'])
      ?? (customer ? pickString(customer, ['fullName', 'name']) : undefined),
    resolutionStatus: toResolutionStatus(pickString(record, ['resolutionStatus', 'status'])),
    note: pickString(record, ['note', 'resolutionNote']),
    resolvedByManagerId: pickString(record, ['resolvedByManagerId', 'byManagerId']),
    resolvedAt: pickString(record, ['resolvedAt']),
    createdAt: pickString(record, ['createdAt', 'at']),
  };
};

export const mapAlertResolvedEvent = (payload: unknown): AlertResolvedEvent | undefined => {
  const record = asRecord(payload);
  const alertId = record && pickString(record, ['alertId', 'id']);
  if (!record || !alertId) {
    return undefined;
  }

  return {
    alertId,
    resolutionStatus: pickString(record, ['resolutionStatus', 'status']),
    byManagerId: pickString(record, ['byManagerId']),
    at: pickString(record, ['at']),
  };
};

// ---------- API Calls ----------

export const alertService = {
  /**
   * List security alerts (branch-scoped server-side).
   */
  async listAlerts(params?: AlertListParams): Promise<ApiListResult<SecurityAlert>> {
    const response = await api.get<unknown>('/manager/alerts', { params });
    return normalizeListResponse(response.data, mapAlert);
  },

  /**
   * Fetch a single security alert.
   */
  async getAlert(alertId: string): Promise<SecurityAlert | undefined> {
    const response = await api.get<unknown>(`/manager/alerts/${alertId}`);
    return normalizeItemResponse(response.data, mapAlert);
  },

  /**
   * Resolve or dismiss a security alert.
   */
  resolveAlert(alertId: string, data: ResolveAlertInput) {
    return api.patch<ApiResponse<unknown>>(`/manager/alerts/${alertId}/resolve`, data);
  },
};
