import axios from 'axios';

export type ApiListResult<T> = {
  data: T[];
  total: number;
};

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

  const listKeys = ['items', 'rows', 'results', 'records', 'list', 'managers', 'customers', 'branches', 'data'];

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
