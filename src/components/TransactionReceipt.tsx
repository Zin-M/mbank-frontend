import { Alert, Card, Descriptions, Space, Typography, message } from 'antd';
import { CheckCircleFilled, CopyOutlined } from '@ant-design/icons';
import type { TransactionResult } from '../services/transactionService';
import {
  formatCurrency,
  TransactionStatusTag,
  TransactionTypeTag,
} from './transactionHelpers';

const { Text } = Typography;

const formatDateTime = (value?: string): string => {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
};

interface TransactionReceiptProps {
  result: TransactionResult;
  // Fallback label when the response omits the transaction type (e.g. "Deposit").
  fallbackType?: string;
}

export const TransactionReceipt: React.FC<TransactionReceiptProps> = ({
  result,
  fallbackType,
}) => {
  const { transaction, balance, replayed } = result;

  const copyReference = (reference: string) => {
    navigator.clipboard
      ?.writeText(reference)
      .then(() => message.success('Reference ID copied'))
      .catch(() => undefined);
  };

  return (
    <Card
      style={{ marginTop: 20, borderColor: '#b7eb8f' }}
      styles={{ body: { padding: 20 } }}
    >
      <Space align="center" style={{ marginBottom: 16 }}>
        <CheckCircleFilled style={{ color: '#52c41a', fontSize: 22 }} />
        <Text strong style={{ fontSize: 16 }}>
          {replayed ? 'Already processed' : 'Transaction successful'}
        </Text>
      </Space>

      {replayed && (
        <Alert
          type="info"
          showIcon
          message="This request was already processed — showing the original result."
          style={{ marginBottom: 16 }}
        />
      )}

      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="Type">
          {transaction?.type && transaction.type !== 'Unknown' ? (
            <TransactionTypeTag type={transaction.type} />
          ) : (
            fallbackType ?? '—'
          )}
        </Descriptions.Item>
        <Descriptions.Item label="Amount">
          {transaction ? formatCurrency(transaction.amount) : '—'}
        </Descriptions.Item>
        <Descriptions.Item label="Status">
          {transaction?.status && transaction.status !== 'Unknown' ? (
            <TransactionStatusTag status={transaction.status} />
          ) : (
            '—'
          )}
        </Descriptions.Item>
        {transaction?.referenceId && (
          <Descriptions.Item label="Reference ID">
            <Space size={6}>
              <Text copyable={false} style={{ fontFamily: 'monospace' }}>
                {transaction.referenceId}
              </Text>
              <CopyOutlined
                onClick={() => copyReference(transaction.referenceId as string)}
                style={{ cursor: 'pointer', opacity: 0.65 }}
                title="Copy reference ID"
              />
            </Space>
          </Descriptions.Item>
        )}
        {balance !== undefined && (
          <Descriptions.Item label="New balance">
            {formatCurrency(balance)}
          </Descriptions.Item>
        )}
        <Descriptions.Item label="Date">
          {formatDateTime(transaction?.createdAt)}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};
