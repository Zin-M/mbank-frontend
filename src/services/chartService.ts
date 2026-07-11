import api from './api';

// Dashboard chart endpoints (see backend spec): every payload arrives inside the
// standard { success, data } envelope. Money values are decimal strings with two
// fraction digits; we convert to numbers only for plotting/display.

export type ChartWindowParams = {
  days?: number;
  from?: string;
  to?: string;
  granularity?: 'day' | 'week';
};

export interface VolumePoint {
  date: string;
  deposits: number;
  withdrawals: number;
  transfers: number;
  count: number;
}

export interface MixItem {
  type: 'Deposit' | 'Withdrawal' | 'Transfer_In' | 'Transfer_Out' | string;
  count: number;
  amount: number;
}

export interface GrowthPoint {
  date: string;
  registered: number;
  approved: number;
  cumulative: number;
}

export interface AlertStatusRow {
  status: 'Open' | 'Resolved' | 'Dismissed' | string;
  high: number;
  critical: number;
}

export interface AlertsSummary {
  byStatus: AlertStatusRow[];
  avgResolutionMinutes: number | null;
}

export interface TierSlice {
  tierId: string;
  tierName: string;
  customers: number;
}

export interface BranchComparisonRow {
  branchId: string;
  branchName: string;
  volume: number;
  transactions: number;
  customers: number;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const unwrap = (responseData: unknown): Record<string, unknown> => {
  if (isRecord(responseData) && isRecord(responseData.data)) {
    return responseData.data;
  }
  return isRecord(responseData) ? responseData : {};
};

const toNumber = (value: unknown): number => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const toArray = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

const str = (record: Record<string, unknown>, key: string): string =>
  typeof record[key] === 'string' ? (record[key] as string) : '';

const base = '/manager/dashboard/charts';

export const chartService = {
  async getTransactionVolume(params?: ChartWindowParams): Promise<VolumePoint[]> {
    const response = await api.get<unknown>(`${base}/transaction-volume`, { params });
    return toArray(unwrap(response.data).series).map((row) => ({
      date: str(row, 'date'),
      deposits: toNumber(row.deposits),
      withdrawals: toNumber(row.withdrawals),
      transfers: toNumber(row.transfers),
      count: toNumber(row.count),
    }));
  },

  async getTransactionMix(params?: ChartWindowParams): Promise<MixItem[]> {
    const response = await api.get<unknown>(`${base}/transaction-mix`, { params });
    return toArray(unwrap(response.data).items).map((row) => ({
      type: str(row, 'type'),
      count: toNumber(row.count),
      amount: toNumber(row.amount),
    }));
  },

  async getCustomerGrowth(params?: ChartWindowParams): Promise<GrowthPoint[]> {
    const response = await api.get<unknown>(`${base}/customer-growth`, { params });
    return toArray(unwrap(response.data).series).map((row) => ({
      date: str(row, 'date'),
      registered: toNumber(row.registered),
      approved: toNumber(row.approved),
      cumulative: toNumber(row.cumulative),
    }));
  },

  async getAlertsSummary(params?: ChartWindowParams): Promise<AlertsSummary> {
    const response = await api.get<unknown>(`${base}/alerts-summary`, { params });
    const payload = unwrap(response.data);
    const avg = payload.avgResolutionMinutes;
    return {
      byStatus: toArray(payload.byStatus).map((row) => ({
        status: str(row, 'status'),
        high: toNumber(row.high),
        critical: toNumber(row.critical),
      })),
      avgResolutionMinutes:
        typeof avg === 'number' && Number.isFinite(avg) ? avg : null,
    };
  },

  async getTierDistribution(): Promise<TierSlice[]> {
    const response = await api.get<unknown>(`${base}/tier-distribution`);
    return toArray(unwrap(response.data).items).map((row) => ({
      tierId: str(row, 'tierId'),
      tierName: str(row, 'tierName'),
      customers: toNumber(row.customers),
    }));
  },

  /** Admin only — Branch_Manager receives 403; don't call for them. */
  async getBranchComparison(params?: ChartWindowParams): Promise<BranchComparisonRow[]> {
    const response = await api.get<unknown>(`${base}/branch-comparison`, { params });
    return toArray(unwrap(response.data).items).map((row) => ({
      branchId: str(row, 'branchId'),
      branchName: str(row, 'branchName'),
      volume: toNumber(row.volume),
      transactions: toNumber(row.transactions),
      customers: toNumber(row.customers),
    }));
  },
};
