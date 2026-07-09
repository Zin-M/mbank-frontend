import api from './api';
import {
  normalizeListResponse,
  pickString,
  type ApiListResult,
} from './apiResponseUtils';

export type AuditActorType = 'Manager' | 'Customer' | 'System';

export interface AuditLog {
  id: string;
  actionType: string;
  actorType: string;
  actorName?: string;
  actorId?: string;
  targetType?: string;
  targetId?: string;
  // Human-readable before/after when the record captures a value change
  // (e.g. a tier change: oldValue "Standard" -> newValue "Gold").
  oldValue?: string;
  newValue?: string;
  details?: string;
  createdAt?: string;
}

export type AuditLogListParams = {
  page?: number;
  limit?: number;
  actionType?: string;
  actorType?: AuditActorType;
  targetType?: string;
  targetId?: string;
  customerId?: string;
  managerId?: string;
  from?: string;
  to?: string;
};

const asRecord = (value: unknown): Record<string, unknown> | undefined => (
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined
);

// Stringifies a metadata value for display, whether it arrives as a scalar or
// a nested tier/name object.
const asDisplay = (value: unknown): string | undefined => {
  if (value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  const record = asRecord(value);
  if (record) {
    return pickString(record, ['name', 'tierName', 'label', 'status', 'id']) ?? JSON.stringify(record);
  }

  return undefined;
};

const mapAuditLog = (item: unknown): AuditLog | undefined => {
  const record = asRecord(item);
  if (!record) {
    return undefined;
  }

  const id = pickString(record, ['id', 'auditLogId', 'logId', '_id']);
  const actionType = pickString(record, ['actionType', 'action', 'type', 'event']);

  if (!id || !actionType) {
    return undefined;
  }

  const actor = asRecord(record.actor);
  const target = asRecord(record.target);
  const metadata = asRecord(record.metadata) ?? asRecord(record.details) ?? record;

  return {
    id,
    actionType,
    actorType: pickString(record, ['actorType']) ?? (actor ? pickString(actor, ['type']) : undefined) ?? 'System',
    actorName:
      pickString(record, ['actorName', 'performedBy', 'managerName'])
      ?? (actor ? pickString(actor, ['fullName', 'name', 'email']) : undefined),
    actorId: pickString(record, ['actorId', 'managerId', 'performedById']),
    targetType: pickString(record, ['targetType']) ?? (target ? pickString(target, ['type']) : undefined),
    targetId:
      pickString(record, ['targetId', 'customerId'])
      ?? (target ? pickString(target, ['id']) : undefined),
    oldValue: asDisplay(metadata.oldValue ?? metadata.from ?? metadata.previous ?? metadata.oldTier),
    newValue: asDisplay(metadata.newValue ?? metadata.to ?? metadata.current ?? metadata.newTier),
    details: typeof record.details === 'string' ? record.details : pickString(record, ['description', 'message']),
    createdAt: pickString(record, ['createdAt', 'timestamp', 'occurredAt']),
  };
};

export const auditLogService = {
  listAuditLogs(params?: AuditLogListParams): Promise<ApiListResult<AuditLog>> {
    return api
      .get<unknown>('/manager/audit-logs', { params })
      .then((response) => normalizeListResponse(response.data, mapAuditLog));
  },
};
