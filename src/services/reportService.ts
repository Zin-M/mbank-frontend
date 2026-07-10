import api from './api';

/**
 * Reports & exports (Swagger tag "Reports"). Every report endpoint returns JSON
 * by default or a CSV attachment with `format=csv`, so each report exposes both
 * `fetch` (on-screen data) and `downloadCsv` (browser file download). The JSON
 * response shapes are intentionally loose here — the table layer renders them
 * generically — so this service only types the request parameters.
 */

export type DateRangeParams = {
  from?: string;
  to?: string;
};

export type AuditExportParams = DateRangeParams & {
  actionType?: string;
  actorType?: 'Manager' | 'Customer' | 'System';
};

export type KycPendingParams = {
  /** Admin-only branch filter; ignored for branch-scoped managers. */
  branchId?: string;
};

export type StatementParams = DateRangeParams;

// Pulls the filename from a Content-Disposition header, tolerating both the
// RFC 5987 (filename*=UTF-8'') and the plain quoted forms.
const filenameFromDisposition = (disposition?: string): string | undefined => {
  if (!disposition) {
    return undefined;
  }

  const encoded = disposition.match(/filename\*=(?:UTF-8'')?([^;]+)/i);
  if (encoded?.[1]) {
    try {
      return decodeURIComponent(encoded[1].replace(/^"|"$/g, ''));
    } catch {
      /* fall through to the plain form */
    }
  }

  const plain = disposition.match(/filename="?([^";]+)"?/i);
  return plain?.[1];
};

const saveBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

const fetchJson = async (path: string, params?: Record<string, unknown>): Promise<unknown> => {
  const response = await api.get<unknown>(path, { params: { ...params, format: 'json' } });
  const data = response.data;

  // Unwrap the standard { success, data } envelope when present.
  if (typeof data === 'object' && data !== null && 'data' in data) {
    return (data as { data: unknown }).data;
  }

  return data;
};

const downloadCsv = async (
  path: string,
  fallbackName: string,
  params?: Record<string, unknown>,
): Promise<void> => {
  const response = await api.get(path, {
    params: { ...params, format: 'csv' },
    responseType: 'blob',
  });

  const disposition = response.headers?.['content-disposition'] as string | undefined;
  const blob = new Blob([response.data as BlobPart], { type: 'text/csv;charset=utf-8;' });
  saveBlob(blob, filenameFromDisposition(disposition) ?? fallbackName);
};

const stamp = () => new Date().toISOString().slice(0, 10);

export const reportService = {
  // ----- Manager reports (/manager/reports/*) -----
  kycPending: {
    fetch: (params?: KycPendingParams) => fetchJson('/manager/reports/kyc-pending', params),
    downloadCsv: (params?: KycPendingParams) =>
      downloadCsv('/manager/reports/kyc-pending', `kyc-pending-${stamp()}.csv`, params),
  },

  alerts: {
    fetch: (params?: DateRangeParams) => fetchJson('/manager/reports/alerts', params),
    downloadCsv: (params?: DateRangeParams) =>
      downloadCsv('/manager/reports/alerts', `alert-summary-${stamp()}.csv`, params),
  },

  tierUpgrades: {
    fetch: (params?: DateRangeParams) => fetchJson('/manager/reports/tier-upgrades', params),
    downloadCsv: (params?: DateRangeParams) =>
      downloadCsv('/manager/reports/tier-upgrades', `tier-upgrades-${stamp()}.csv`, params),
  },

  auditExport: {
    fetch: (params?: AuditExportParams) => fetchJson('/manager/reports/audit-logs', params),
    downloadCsv: (params?: AuditExportParams) =>
      downloadCsv('/manager/reports/audit-logs', `audit-log-${stamp()}.csv`, params),
  },

  // ----- Customer statement (/reports/statement) -----
  statement: {
    fetch: (params?: StatementParams) => fetchJson('/reports/statement', params),
    downloadCsv: (params?: StatementParams) =>
      downloadCsv('/reports/statement', `statement-${stamp()}.csv`, params),
  },
};
