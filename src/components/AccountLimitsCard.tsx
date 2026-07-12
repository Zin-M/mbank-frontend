import { Card, Progress, Space, Tag, Tooltip, Typography } from 'antd';
import { CrownOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type { AccountLimits, DailyLimitDimension } from '../services/transactionService';
import { formatCurrency } from './transactionHelpers';

const { Text } = Typography;

const usedPercent = (used: number, limit: number | null): number =>
  limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

// Nearing the cap gets a warmer bar; over-90% goes red.
const barColor = (percent: number): string =>
  percent >= 90 ? '#cf1322' : percent >= 70 ? '#faad14' : '#667eea';

interface LimitRowProps {
  label: string;
  dimension: DailyLimitDimension;
  format: (value: number) => string;
}

const LimitRow: React.FC<LimitRowProps> = ({ label, dimension, format }) => {
  // null limit = unlimited → no progress bar.
  if (dimension.limit === null) {
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text>{label}</Text>
        <Tag color="green">No limit</Tag>
      </div>
    );
  }

  const percent = usedPercent(dimension.used, dimension.limit);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
        <Text>{label}</Text>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {format(dimension.used)} of {format(dimension.limit)}
        </Text>
      </div>
      <Progress percent={percent} showInfo={false} strokeColor={barColor(percent)} size="small" />
      <Text type="secondary" style={{ fontSize: 12 }}>
        {format(dimension.remaining ?? 0)} remaining today
      </Text>
    </div>
  );
};

const formatCount = (value: number): string => value.toLocaleString();

interface AccountLimitsCardProps {
  limits?: AccountLimits;
}

export const AccountLimitsCard: React.FC<AccountLimitsCardProps> = ({ limits }) => {
  if (!limits) {
    return null;
  }

  const { tier, amount, count, perTransactionCap } = limits;

  return (
    <Card
      title="Daily Limits"
      style={{ marginTop: 24 }}
      extra={tier && (
        <Space size={6}>
          <Tag icon={<CrownOutlined />} color="blue">{tier.name}</Tag>
          {tier.requiresStepUpAuth && (
            <Tooltip title="Transfers or withdrawals over your daily limit will ask for a one-time code emailed to you.">
              <Tag icon={<SafetyCertificateOutlined />} color="gold">Step-up</Tag>
            </Tooltip>
          )}
        </Space>
      )}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <LimitRow label="Daily amount" dimension={amount} format={formatCurrency} />
        <LimitRow label="Daily transactions" dimension={count} format={formatCount} />

        {perTransactionCap !== null && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <Text type="secondary">Max per transaction</Text>
            <Text strong>{formatCurrency(perTransactionCap)}</Text>
          </div>
        )}

        <Text type="secondary" style={{ fontSize: 12 }}>
          Limits apply to outbound activity (withdrawals and outgoing transfers) and reset daily.
        </Text>
      </Space>
    </Card>
  );
};
