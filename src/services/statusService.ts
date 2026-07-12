import api from './api';
import { pickBoolean, pickString } from './apiResponseUtils';

export interface AppStatus {
  maintenanceMode: boolean;
  // Text for the full-screen maintenance page (set while in maintenance).
  message?: string;
  // Admin announcement shown as a dismissible info banner when NOT in maintenance.
  notice?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export const statusService = {
  /**
   * Public service status (no auth). Used for the maintenance banner.
   * Returns maintenanceMode=false if the endpoint is unavailable, so the
   * banner simply stays hidden rather than surfacing an error.
   */
  async getStatus(): Promise<AppStatus> {
    const response = await api.get<unknown>('/status');
    const payload =
      isRecord(response.data) && isRecord(response.data.data)
        ? response.data.data
        : response.data;

    if (!isRecord(payload)) {
      return { maintenanceMode: false };
    }

    return {
      maintenanceMode: pickBoolean(payload, ['maintenanceMode', 'maintenance']) ?? false,
      message: pickString(payload, ['maintenanceMessage', 'message']),
      notice: pickString(payload, ['notice', 'noticeAnnouncement']),
    };
  },
};
