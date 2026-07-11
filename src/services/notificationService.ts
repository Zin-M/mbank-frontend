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

export interface AppNotification {
  id: string;
  eventType: string;
  title: string;
  body?: string;
  metadata?: Record<string, unknown>;
  isRead: boolean;
  readAt?: string;
  createdAt?: string;
}

export type NotificationStatus = 'read' | 'unread';

export type NotificationListParams = {
  page?: number;
  limit?: number;
  status?: NotificationStatus;
  eventType?: string;
};

export type NotificationSurface = 'manager' | 'customer';

// ---------- Helpers ----------

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

// The success envelope wraps the payload in `data`; unwrap one level.
const unwrap = (data: unknown): unknown => {
  const record = asRecord(data);
  return record && 'data' in record ? record.data : data;
};

export const mapNotification = (item: unknown): AppNotification | undefined => {
  const record = asRecord(item);
  if (!record) {
    return undefined;
  }

  const id = pickString(record, ['id', '_id']);
  if (!id) {
    return undefined;
  }

  return {
    id,
    eventType: pickString(record, ['eventType']) ?? '',
    title: pickString(record, ['title']) ?? 'Notification',
    body: pickString(record, ['body']),
    metadata: asRecord(record.metadata),
    isRead: pickBoolean(record, ['isRead']) ?? false,
    readAt: pickString(record, ['readAt']),
    createdAt: pickString(record, ['createdAt']),
  };
};

export interface NotificationService {
  listNotifications(params?: NotificationListParams): Promise<ApiListResult<AppNotification>>;
  getUnreadCount(): Promise<number>;
  markAllRead(): Promise<number>;
  markRead(notificationId: string): Promise<void>;
  markUnread(notificationId: string): Promise<void>;
}

const createNotificationService = (surface: NotificationSurface): NotificationService => {
  const base = surface === 'manager' ? '/manager/notifications' : '/notifications';

  return {
    async listNotifications(params) {
      const response = await api.get<unknown>(base, { params });
      return normalizeListResponse(response.data, mapNotification);
    },

    async getUnreadCount() {
      const response = await api.get<unknown>(`${base}/unread-count`);
      const payload = asRecord(unwrap(response.data));
      return payload ? pickNumber(payload, ['unread']) ?? 0 : 0;
    },

    async markAllRead() {
      const response = await api.patch<unknown>(`${base}/read-all`);
      const payload = asRecord(unwrap(response.data));
      return payload ? pickNumber(payload, ['markedRead']) ?? 0 : 0;
    },

    async markRead(notificationId) {
      await api.patch<ApiResponse<unknown>>(`${base}/${notificationId}/read`);
    },

    async markUnread(notificationId) {
      await api.patch<ApiResponse<unknown>>(`${base}/${notificationId}/unread`);
    },
  };
};

export const managerNotificationService = createNotificationService('manager');
export const customerNotificationService = createNotificationService('customer');
