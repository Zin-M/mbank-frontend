import api from './api';
import type { ApiResponse } from './authService';
import {
  normalizeItemResponse,
  normalizeListResponse,
  pickNumber,
  pickString,
  type ApiListResult,
} from './apiResponseUtils';

// ---------- Domain types ----------

export type TicketStatus = 'Open' | 'In_Progress' | 'Resolved' | 'Closed';

export type TicketCategory =
  | 'General'
  | 'Transaction'
  | 'Account'
  | 'Card'
  | 'Complaint'
  | 'Other';

/** Who authored a ticket message — used to align chat bubbles. */
export type SenderRole = 'customer' | 'staff';

export interface TicketMessage {
  id: string;
  ticketId?: string;
  body: string;
  senderRole: SenderRole;
  senderName?: string;
  createdAt?: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  status: string;
  customerId?: string;
  customerName?: string;
  assignedToId?: string;
  assignedToName?: string;
  messageCount?: number;
  lastMessageAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TicketDetail extends SupportTicket {
  messages: TicketMessage[];
}

// ---------- Inputs ----------

export interface CreateTicketInput {
  category: TicketCategory;
  subject: string;
  message: string;
}

export interface UpdateTicketInput {
  status?: TicketStatus;
  assignToMe?: boolean;
}

export type TicketListParams = {
  page?: number;
  limit?: number;
  status?: TicketStatus;
};

export type ManagerTicketListParams = TicketListParams & {
  category?: TicketCategory;
  customerId?: string;
  assignedToMe?: boolean;
};

// ---------- Mapping helpers ----------

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

// Message payloads may label the author in a variety of ways depending on the
// endpoint; probe the common shapes and fall back on the presence of a
// staff/manager id versus a customer id.
const resolveSenderRole = (record: Record<string, unknown>): SenderRole => {
  const label = pickString(record, [
    'senderRole',
    'senderType',
    'authorType',
    'authorRole',
    'sender',
    'author',
    'role',
    'from',
  ]);
  if (label) {
    if (/staff|manager|admin|agent|support/i.test(label)) {
      return 'staff';
    }
    if (/customer|client|user/i.test(label)) {
      return 'customer';
    }
  }

  for (const key of ['isStaff', 'fromStaff', 'byStaff', 'isManager']) {
    if (record[key] === true) {
      return 'staff';
    }
  }
  if (record.isCustomer === true) {
    return 'customer';
  }

  if (pickString(record, ['managerId', 'staffId', 'adminId', 'agentId'])) {
    return 'staff';
  }

  return 'customer';
};

const mapMessage = (item: unknown): TicketMessage | undefined => {
  const record = asRecord(item);
  if (!record) {
    return undefined;
  }

  // Sender name arrives on the nested customer/manager relation depending on
  // who authored the message.
  const sender =
    asRecord(record.sender) ??
    asRecord(record.author) ??
    asRecord(record.manager) ??
    asRecord(record.customer);
  const body = pickString(record, ['messageText', 'message', 'body', 'content', 'text']);
  const id =
    pickString(record, ['id', 'messageId', '_id']) ??
    `${pickString(record, ['createdAt', 'sentAt']) ?? Date.now()}`;

  return {
    id,
    ticketId: pickString(record, ['ticketId', 'supportTicketId']),
    body: body ?? '',
    senderRole: resolveSenderRole(record),
    senderName:
      pickString(record, ['senderName', 'authorName', 'fullName', 'name']) ??
      (sender ? pickString(sender, ['fullName', 'name']) : undefined),
    createdAt: pickString(record, ['createdAt', 'sentAt', 'timestamp']),
  };
};

const mapTicket = (item: unknown): SupportTicket | undefined => {
  const record = asRecord(item);
  if (!record) {
    return undefined;
  }

  const id = pickString(record, ['id', 'ticketId', '_id']);
  if (!id) {
    return undefined;
  }

  const customer = asRecord(record.customer);
  // The assigned staff member arrives as `managerId` + nested `manager`.
  const assignee =
    asRecord(record.manager) ?? asRecord(record.assignedTo) ?? asRecord(record.assignee);
  const count = asRecord(record._count);

  return {
    id,
    subject: pickString(record, ['subject', 'title']) ?? '(no subject)',
    category: pickString(record, ['category', 'type']) ?? 'General',
    status: pickString(record, ['status']) ?? 'Open',
    customerId:
      pickString(record, ['customerId']) ??
      (customer ? pickString(customer, ['id', '_id']) : undefined),
    customerName:
      pickString(record, ['customerName', 'customerFullName']) ??
      (customer ? pickString(customer, ['fullName', 'name']) : undefined),
    assignedToId:
      pickString(record, ['managerId', 'assignedToId', 'assigneeId']) ??
      (assignee ? pickString(assignee, ['id', '_id']) : undefined),
    assignedToName:
      pickString(record, ['assignedToName', 'assigneeName']) ??
      (assignee ? pickString(assignee, ['fullName', 'name']) : undefined),
    messageCount:
      pickNumber(record, ['messageCount', 'messagesCount', 'replyCount']) ??
      (count ? pickNumber(count, ['messages']) : undefined),
    lastMessageAt: pickString(record, ['lastMessageAt', 'lastRepliedAt']),
    createdAt: pickString(record, ['createdAt']),
    updatedAt: pickString(record, ['updatedAt']),
  };
};

// Reply endpoints respond with `{ message, ticket }` — unwrap to the message.
const mapReplyResponse = (item: unknown): TicketMessage | undefined => {
  const record = asRecord(item);
  return mapMessage(record && 'message' in record && asRecord(record.message) ? record.message : item);
};

const mapTicketDetail = (item: unknown): TicketDetail | undefined => {
  const base = mapTicket(item);
  const record = asRecord(item);
  if (!base) {
    return undefined;
  }

  const rawMessages =
    (record && (record.messages ?? record.thread ?? record.replies ?? record.conversation)) ?? [];
  const messages = Array.isArray(rawMessages)
    ? rawMessages.map(mapMessage).filter((m): m is TicketMessage => m !== undefined)
    : [];

  return { ...base, messages };
};

// ---------- Realtime event mappers ----------

export interface SupportTicketEvent {
  ticketId?: string;
  subject?: string;
  category?: string;
  status?: string;
  customerId?: string;
  customerName?: string;
}

export interface SupportMessageEvent {
  ticketId?: string;
  messageId?: string;
  body: string;
  senderRole: SenderRole;
  senderName?: string;
}

export const mapTicketEvent = (payload: unknown): SupportTicketEvent | undefined => {
  const record = asRecord(payload);
  if (!record) {
    return undefined;
  }
  const ticket = mapTicket(record.ticket ?? record);
  return {
    ticketId:
      pickString(record, ['ticketId', 'id', 'supportTicketId']) ?? ticket?.id,
    subject: ticket?.subject,
    category: ticket?.category,
    status: ticket?.status,
    customerId: ticket?.customerId,
    customerName: ticket?.customerName,
  };
};

// Note: the realtime payload carries only a 120-char `preview` of the message,
// not the full text — refetch the thread over HTTP to display the message.
export const mapMessageEvent = (payload: unknown): SupportMessageEvent | undefined => {
  const record = asRecord(payload);
  if (!record) {
    return undefined;
  }
  const nested = asRecord(record.message);
  const source = nested ?? record;
  const mapped = mapMessage(source);
  return {
    ticketId:
      pickString(record, ['ticketId', 'supportTicketId']) ?? mapped?.ticketId,
    messageId: pickString(record, ['messageId']) ?? mapped?.id,
    body: pickString(record, ['preview']) ?? mapped?.body ?? '',
    senderRole: mapped?.senderRole ?? 'staff',
    senderName: pickString(record, ['senderName']) ?? mapped?.senderName,
  };
};

// ---------- Service ----------

export const supportService = {
  // Customer-facing
  listMyTickets(params?: TicketListParams): Promise<ApiListResult<SupportTicket>> {
    return api
      .get<unknown>('/support/tickets', { params })
      .then((res) => normalizeListResponse(res.data, mapTicket));
  },

  getMyTicket(ticketId: string): Promise<TicketDetail | undefined> {
    return api
      .get<unknown>(`/support/tickets/${ticketId}`)
      .then((res) => normalizeItemResponse(res.data, mapTicketDetail));
  },

  createTicket(data: CreateTicketInput): Promise<SupportTicket | undefined> {
    return api
      .post<ApiResponse<unknown>>('/support/tickets', data)
      .then((res) => normalizeItemResponse(res.data, mapTicket));
  },

  replyToMyTicket(ticketId: string, message: string): Promise<TicketMessage | undefined> {
    return api
      .post<ApiResponse<unknown>>(`/support/tickets/${ticketId}/messages`, { message })
      .then((res) => normalizeItemResponse(res.data, mapReplyResponse));
  },

  // Manager / staff-facing (branch-scoped server-side)
  listTickets(params?: ManagerTicketListParams): Promise<ApiListResult<SupportTicket>> {
    return api
      .get<unknown>('/manager/support/tickets', { params })
      .then((res) => normalizeListResponse(res.data, mapTicket));
  },

  getTicket(ticketId: string): Promise<TicketDetail | undefined> {
    return api
      .get<unknown>(`/manager/support/tickets/${ticketId}`)
      .then((res) => normalizeItemResponse(res.data, mapTicketDetail));
  },

  updateTicket(ticketId: string, data: UpdateTicketInput): Promise<SupportTicket | undefined> {
    return api
      .patch<ApiResponse<unknown>>(`/manager/support/tickets/${ticketId}`, data)
      .then((res) => normalizeItemResponse(res.data, mapTicket));
  },

  replyAsStaff(ticketId: string, message: string): Promise<TicketMessage | undefined> {
    return api
      .post<ApiResponse<unknown>>(`/manager/support/tickets/${ticketId}/messages`, { message })
      .then((res) => normalizeItemResponse(res.data, mapReplyResponse));
  },
};
