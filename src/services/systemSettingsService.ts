import api from './api';
import type { ApiResponse } from './authService';
import { shouldTryNextEndpoint } from './apiResponseUtils';

export type SettingValue = string | number | boolean | null;

export type SystemSettings = Record<string, SettingValue>;

const settingsPaths = [
  '/manager/system-settings',
  '/manager/settings',
  '/system-settings',
  '/settings',
];

const hiddenSettingKeys = new Set([
  'id',
  '_id',
  'created_at',
  'createdAt',
  'created_by',
  'createdBy',
  'updated_at',
  'updatedAt',
  'updated_by',
  'updatedBy',
]);

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const unwrapPayload = (responseData: unknown): unknown => {
  if (!isRecord(responseData)) {
    return responseData;
  }

  if (isRecord(responseData.data)) {
    return responseData.data;
  }

  if (isRecord(responseData.settings)) {
    return responseData.settings;
  }

  return responseData;
};

const normalizeSettings = (responseData: unknown): SystemSettings => {
  const payload = unwrapPayload(responseData);

  if (!isRecord(payload)) {
    return {};
  }

  return Object.entries(payload).reduce<SystemSettings>((settings, [key, value]) => {
    if (hiddenSettingKeys.has(key)) {
      return settings;
    }

    if (
      typeof value === 'string'
      || typeof value === 'number'
      || typeof value === 'boolean'
      || value === null
    ) {
      settings[key] = value;
    }

    return settings;
  }, {});
};

const requestFirstAvailableEndpoint = async <T>(
  method: 'get' | 'patch' | 'put',
  paths: string[],
  data?: unknown,
): Promise<T> => {
  let lastError: unknown;

  for (const path of paths) {
    try {
      const response = method === 'get'
        ? await api.get<unknown>(path)
        : await api[method]<ApiResponse<unknown>>(path, data);

      return normalizeSettings(response.data) as T;
    } catch (error) {
      lastError = error;

      if (!shouldTryNextEndpoint(error)) {
        throw error;
      }
    }
  }

  throw lastError;
};

export const systemSettingsService = {
  getSettings(): Promise<SystemSettings> {
    return requestFirstAvailableEndpoint<SystemSettings>('get', settingsPaths);
  },

  updateSettings(data: SystemSettings): Promise<SystemSettings> {
    return requestFirstAvailableEndpoint<SystemSettings>('patch', settingsPaths, data);
  },

  replaceSettings(data: SystemSettings): Promise<SystemSettings> {
    return requestFirstAvailableEndpoint<SystemSettings>('put', settingsPaths, data);
  },

  async saveSettings(data: SystemSettings): Promise<SystemSettings> {
    try {
      return await this.updateSettings(data);
    } catch (error) {
      if (shouldTryNextEndpoint(error)) {
        return this.replaceSettings(data);
      }

      throw error;
    }
  },
};
