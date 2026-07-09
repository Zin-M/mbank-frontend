import { Tag } from 'antd';

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

export const formatCurrency = (value: number | string | undefined): string => {
  const amount = typeof value === 'string' ? Number(value) : value;

  if (amount === undefined || !Number.isFinite(amount)) {
    return '—';
  }

  return currencyFormatter.format(amount);
};

const typeColors: Record<string, string> = {
  Deposit: 'green',
  Transfer_In: 'green',
  Reversal_Credit: 'green',
  Withdrawal: 'red',
  Transfer_Out: 'red',
  Reversal_Debit: 'red',
};

const typeLabels: Record<string, string> = {
  Deposit: 'Deposit',
  Withdrawal: 'Withdrawal',
  Transfer_In: 'Transfer In',
  Transfer_Out: 'Transfer Out',
  Reversal_Credit: 'Reversal Credit',
  Reversal_Debit: 'Reversal Debit',
};

const statusColors: Record<string, string> = {
  Completed: 'green',
  Pending: 'gold',
  Failed: 'red',
  RolledBack: 'volcano',
};

// Credits add to the balance; debits subtract from it.
export const isCredit = (type: string): boolean => (
  type === 'Deposit' || type === 'Transfer_In' || type === 'Reversal_Credit'
);

export const TransactionTypeTag: React.FC<{ type: string }> = ({ type }) => (
  <Tag color={typeColors[type] ?? 'default'}>{typeLabels[type] ?? type}</Tag>
);

export const TransactionStatusTag: React.FC<{ status: string }> = ({ status }) => (
  <Tag color={statusColors[status] ?? 'default'}>{status}</Tag>
);

// Unified customer/account status (account status is merged into customer status).
const accountStatusColors: Record<string, string> = {
  Active: 'green',
  Frozen: 'red',
  Rejected: 'red',
  Suspended: 'orange',
  Pending_Approval: 'gold',
  Unverified: 'default',
  Inactive: 'default',
};

export const AccountStatusTag: React.FC<{ status: string }> = ({ status }) => (
  <Tag color={accountStatusColors[status] ?? 'default'}>{status.replace(/_/g, ' ')}</Tag>
);
