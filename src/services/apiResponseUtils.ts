import axios from 'axios';

export type ApiListResult<T> = {
  data: T[];
  total: number;
};

// Thrown when a request completes with a 2xx status but the body signals a
// business failure via `{ success: false, error }`. Carries the readable
// message so getErrorMessage can surface it like an axios error.
export class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is ApiRecord => (
  typeof value === 'object' && value !== null
);

export const pickString = (value: ApiRecord, keys: string[]) => {
  for (const key of keys) {
    const field = value[key];

    if (typeof field === 'string') {
      return field;
    }
  }

  return undefined;
};

export const pickBoolean = (value: ApiRecord, keys: string[]) => {
  for (const key of keys) {
    const field = value[key];

    if (typeof field === 'boolean') {
      return field;
    }
  }

  return undefined;
};

// Values such as balances and amounts often arrive as numeric strings (e.g. "150").
export const pickNumber = (value: ApiRecord, keys: string[]) => {
  for (const key of keys) {
    const field = value[key];

    if (typeof field === 'number' && Number.isFinite(field)) {
      return field;
    }

    if (typeof field === 'string' && field.trim() !== '') {
      const parsed = Number(field);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return undefined;
};

const getPayload = (responseData: unknown): unknown => {
  if (isRecord(responseData) && 'data' in responseData) {
    return responseData.data;
  }

  return responseData;
};

const pickList = (payload: unknown): unknown[] => {
  if (Array.isArray(payload)) {
    return payload;
  }

  if (!isRecord(payload)) {
    return [];
  }

  const listKeys = ['items', 'rows', 'results', 'records', 'list', 'managers', 'customers', 'branches', 'tickets', 'data'];

  for (const key of listKeys) {
    const value = payload[key];

    if (Array.isArray(value)) {
      return value;
    }
  }

  return [];
};

const pickTotal = (payload: unknown, fallback: number) => {
  if (!isRecord(payload)) {
    return fallback;
  }

  const totalKeys = ['total', 'totalCount', 'count'];

  for (const key of totalKeys) {
    const value = payload[key];

    if (typeof value === 'number') {
      return value;
    }
  }

  return fallback;
};

export const normalizeListResponse = <T>(
  responseData: unknown,
  mapItem: (item: unknown) => T | undefined,
): ApiListResult<T> => {
  const payload = getPayload(responseData);
  const list = pickList(payload).map(mapItem).filter((item): item is T => item !== undefined);

  return {
    data: list,
    total: pickTotal(payload, list.length),
  };
};

export const normalizeItemResponse = <T>(
  responseData: unknown,
  mapItem: (item: unknown) => T | undefined,
): T | undefined => mapItem(getPayload(responseData));

export const shouldTryNextEndpoint = (error: unknown) => (
  axios.isAxiosError(error)
  && (error.response?.status === 404 || error.response?.status === 405)
);

// Normalizes API error payloads into a readable message. The backend uses
// { error: string } for most failures, { error: 'Validation failed',
// message: '[{"field","message"}]' } for validation errors, and some gateways
// answer with a nested object such as { error: { code, message } }. Always
// returns a string — an object leaking into JSX crashes React (error #31).
const readMessage = (value: unknown): string | undefined => {
  if (typeof value === 'string') {
    return value.trim() === '' ? undefined : value;
  }

  if (isRecord(value)) {
    for (const key of ['message', 'error', 'detail', 'description']) {
      const nested = value[key];

      if (typeof nested === 'string' && nested.trim() !== '') {
        return nested;
      }
    }
  }

  return undefined;
};

// Validation errors arrive as a JSON-encoded array of { field, message }.
const readValidationMessages = (raw: string): string | undefined => {
  let details: unknown;

  try {
    details = JSON.parse(raw);
  } catch {
    return undefined;
  }

  if (!Array.isArray(details)) {
    return undefined;
  }

  const messages = details
    .map((detail) => (isRecord(detail) ? detail.message : undefined))
    .filter((item): item is string => typeof item === 'string');

  return messages.length > 0 ? messages.join(', ') : undefined;
};

export const getErrorMessage = (error: unknown, fallback: string): string => {
  // Business failures surfaced from a 2xx body carry their own message.
  if (error instanceof ApiError) {
    return error.message;
  }

  const response = isRecord(error) ? error.response : undefined;
  const data = isRecord(response) ? response.data : undefined;

  if (!isRecord(data)) {
    return fallback;
  }

  if (typeof data.message === 'string' && data.message.trim() !== '') {
    return readValidationMessages(data.message) ?? data.message;
  }

  return readMessage(data.message) ?? readMessage(data.error) ?? fallback;
};
