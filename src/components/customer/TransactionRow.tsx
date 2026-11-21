import { ArrowDownOutlined, ArrowUpOutlined, RollbackOutlined } from '@ant-design/icons';
import type { Transaction } from '../../services/transactionService';
import { formatCurrency, isCredit } from '../transactionHelpers';
import { mb } from '../../theme/customer';
import type { Tone } from '../../theme/customer';
import { IconTile, Pill } from './primitives';

const typeLabels: Record<string, string> = {
  Deposit: 'Deposit',
  Withdrawal: 'Withdrawal',
  Transfer_In: 'Transfer In',
  Transfer_Out: 'Transfer Out',
  Reversal_Credit: 'Reversal Credit',
  Reversal_Debit: 'Reversal Debit',
};

const statusLabels: Record<string, string> = {
  Completed: 'Completed',
  Pending: 'Pending',
  Failed: 'Failed',
  RolledBack: 'Rolled Back',
};

const statusTone = (status: string): Tone => {
  switch (status) {
    case 'Completed':
      return 'positive';
    case 'Pending':
      return 'warning';
    case 'RolledBack':
      return 'volcano';
    case 'Failed':
      return 'negative';
    default:
      return 'neutral';
  }
};

// An in-flight or reversed row is tinted by its status; a settled one by its
// direction.
const tileTone = (item: Transaction): Tone => {
  if (item.status === 'Pending' || item.status === 'RolledBack' || item.status === 'Failed') {
    return statusTone(item.status);
  }
  return isCredit(item.type) ? 'positive' : 'negative';
};

const tileIcon = (item: Transaction): React.ReactNode => {
  if (item.type.startsWith('Reversal')) {
    return <RollbackOutlined />;
  }
  return isCredit(item.type) ? <ArrowDownOutlined /> : <ArrowUpOutlined />;
};

const formatDate = (value?: string): string => {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
};

const SignedAmount: React.FC<{ item: Transaction }> = ({ item }) => {
  const credit = isCredit(item.type);
  return (
    <span style={{ fontWeight: 700, color: credit ? mb.pos : mb.neg, whiteSpace: 'nowrap' }}>
      {credit ? '+' : '−'}
      {formatCurrency(item.amount)}
    </span>
  );
};

interface TransactionRowProps {
  item: Transaction;
  /** `table` is the four-column history row; `compact` stacks for narrow space. */
  variant?: 'table' | 'compact';
  last?: boolean;
}

/** A single transaction line, used in the history list and the home activity card. */
export const TransactionRow: React.FC<TransactionRowProps> = ({
  item,
  variant = 'table',
  last,
}) => {
  const border = last ? undefined : `1px solid ${mb.canvas}`;
  const label = typeLabels[item.type] ?? item.type.replace(/_/g, ' ');

  if (variant === 'compact') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 0',
          borderBottom: border,
        }}
      >
        <IconTile variant={tileTone(item)}>{tileIcon(item)}</IconTile>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: mb.ink }}>{label}</div>
          <div style={{ fontSize: 12, color: mb.muted }}>{formatDate(item.createdAt)}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <SignedAmount item={item} />
          <div style={{ marginTop: 4 }}>
            <Pill variant={statusTone(item.status)}>
              {statusLabels[item.status] ?? item.status}
            </Pill>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '14px 22px',
        borderBottom: border,
      }}
    >
      <div style={{ flex: 2.4, display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
        <IconTile variant={tileTone(item)}>{tileIcon(item)}</IconTile>
        <span style={{ fontSize: 14, fontWeight: 600, color: mb.ink }}>{label}</span>
      </div>
      <div style={{ flex: 1.6, fontSize: 13, color: mb.inkSoft }}>{formatDate(item.createdAt)}</div>
      <div style={{ flex: 1 }}>
        <Pill variant={statusTone(item.status)}>{statusLabels[item.status] ?? item.status}</Pill>
      </div>
      <div style={{ flex: 1, textAlign: 'right' }}>
        <SignedAmount item={item} />
      </div>
    </div>
  );
};
