import { message } from 'antd';
import { CheckOutlined, CopyOutlined } from '@ant-design/icons';
import type { TransactionResult } from '../services/transactionService';
import { formatCurrency } from './transactionHelpers';
import { mb } from '../theme/customer';
import { DetailRow, IconTile } from './customer/primitives';

const formatDateTime = (value?: string): string => {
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

interface TransactionReceiptProps {
  result: TransactionResult;
  // Fallback label when the response omits the transaction type (e.g. "Deposit").
  fallbackType?: string;
}

/** Confirmation receipt card (design 4a). */
export const TransactionReceipt: React.FC<TransactionReceiptProps> = ({
  result,
  fallbackType,
}) => {
  const { transaction, balance, replayed } = result;

  const label =
    transaction?.type && transaction.type !== 'Unknown'
      ? transaction.type.replace(/_/g, ' ')
      : fallbackType ?? 'Transaction';

  const copyReference = (reference: string) => {
    navigator.clipboard
      ?.writeText(reference)
      .then(() => message.success('Reference ID copied'))
      .catch(() => undefined);
  };

  return (
    <div className="mb-card" style={{ height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <IconTile variant="positive" size={28} radius={14}>
          <CheckOutlined style={{ fontSize: 13 }} />
        </IconTile>
        <span className="mb-card-title">
          {label} · {replayed ? 'already processed' : 'successful'}
        </span>
      </div>

      {replayed && (
        <div style={{ fontSize: 12, color: mb.muted, marginBottom: 10 }}>
          This request was already processed — showing the original result.
        </div>
      )}

      <DetailRow label="Amount">
        <strong>{transaction ? formatCurrency(transaction.amount) : '—'}</strong>
      </DetailRow>

      {transaction?.referenceId && (
        <DetailRow label="Reference">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontFamily: 'monospace' }}>{transaction.referenceId}</span>
            <CopyOutlined
              onClick={() => copyReference(transaction.referenceId as string)}
              style={{ cursor: 'pointer', color: mb.muted }}
              title="Copy reference ID"
            />
          </span>
        </DetailRow>
      )}

      {balance !== undefined && (
        <DetailRow label="New balance">
          <strong>{formatCurrency(balance)}</strong>
        </DetailRow>
      )}

      <DetailRow label="Date" last>
        {formatDateTime(transaction?.createdAt)}
      </DetailRow>
    </div>
  );
};
