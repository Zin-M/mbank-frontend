import type { Transaction } from '../services/transactionService';
import { isCredit } from '../components/transactionHelpers';
import type { CashFlowDay } from '../components/customer/CashFlowChart';

/**
 * Month-to-date and last-7-days figures for the customer home (design 3b).
 *
 * The API has no customer-facing aggregate endpoint — chartService is
 * manager-only — so both are derived from a page of recent transactions.
 * Only `Completed` rows count: pending money hasn't moved, and failed or
 * rolled-back rows never did.
 */

const COMPLETED = 'Completed';

const parsedTime = (value?: string): number | undefined => {
  if (!value) {
    return undefined;
  }
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? time : undefined;
};

const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export interface MonthTotals {
  credit: number;
  debit: number;
  /** e.g. "July" — for the "Money in · July" caption. */
  monthLabel: string;
}

export const summarizeMonth = (
  transactions: Transaction[],
  now: Date = new Date(),
): MonthTotals => {
  const totals = { credit: 0, debit: 0 };

  for (const item of transactions) {
    if (item.status !== COMPLETED) {
      continue;
    }
    const time = parsedTime(item.createdAt);
    if (time === undefined) {
      continue;
    }
    const date = new Date(time);
    if (date.getFullYear() !== now.getFullYear() || date.getMonth() !== now.getMonth()) {
      continue;
    }
    if (isCredit(item.type)) {
      totals.credit += item.amount;
    } else {
      totals.debit += item.amount;
    }
  }

  return { ...totals, monthLabel: now.toLocaleString(undefined, { month: 'long' }) };
};

export const buildCashFlow = (
  transactions: Transaction[],
  days = 7,
  now: Date = new Date(),
): CashFlowDay[] => {
  const buckets = new Map<string, CashFlowDay>();

  // Seed every day in the window so gaps render as empty columns.
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    buckets.set(dayKey(date), {
      key: dayKey(date),
      label: date.toLocaleDateString(undefined, { weekday: 'narrow' }),
      credit: 0,
      debit: 0,
    });
  }

  for (const item of transactions) {
    if (item.status !== COMPLETED) {
      continue;
    }
    const time = parsedTime(item.createdAt);
    if (time === undefined) {
      continue;
    }
    const bucket = buckets.get(dayKey(new Date(time)));
    if (!bucket) {
      continue;
    }
    if (isCredit(item.type)) {
      bucket.credit += item.amount;
    } else {
      bucket.debit += item.amount;
    }
  }

  return [...buckets.values()];
};
