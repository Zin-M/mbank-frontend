import { Tooltip } from 'antd';
import { CrownOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import type { AccountLimits, DailyLimitDimension } from '../services/transactionService';
import { formatCurrency } from './transactionHelpers';
import { mb } from '../theme/customer';
import { MeterRow, Pill } from './customer/primitives';

const usedPercent = (used: number, limit: number | null): number =>
  limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;

// Nearing the cap gets a warmer bar; over-90% goes red.
const barColor = (percent: number): string | undefined =>
  percent >= 90 ? mb.neg : percent >= 70 ? '#faad14' : undefined;

interface LimitProps {
  label: string;
  dimension: DailyLimitDimension;
  format: (value: number) => string;
}

const Limit: React.FC<LimitProps> = ({ label, dimension, format }) => {
  // null limit = unlimited → no progress bar.
  if (dimension.limit === null) {
    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: mb.inkSoft }}>{label}</span>
        <Pill variant="positive">No limit</Pill>
      </div>
    );
  }

  const percent = usedPercent(dimension.used, dimension.limit);

  return (
    <MeterRow
      label={label}
      right={`${format(dimension.used)} / ${format(dimension.limit)}`}
      percent={percent}
      color={barColor(percent)}
      hint={`${format(dimension.remaining ?? 0)} remaining today`}
    />
  );
};

const formatCount = (value: number): string => value.toLocaleString();

interface AccountLimitsCardProps {
  limits?: AccountLimits;
  /** Home-bento version: the amount meter only (design 3b). */
  compact?: boolean;
}

/** Daily limits bento card (design 3b / 4a). */
export const AccountLimitsCard: React.FC<AccountLimitsCardProps> = ({ limits, compact }) => {
  if (!limits) {
    return null;
  }

  const { tier, amount, count, perTransactionCap } = limits;

  return (
    <div className="mb-card" style={{ height: compact ? '100%' : undefined }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          marginBottom: 14,
        }}
      >
        <span className="mb-card-title">{compact ? 'Daily limit' : 'Daily limits'}</span>
        {tier && (
          <Pill variant="brand">
            <CrownOutlined />
            {tier.name}
            {tier.requiresStepUpAuth && !compact && (
              <Tooltip title="Transfers or withdrawals over your daily limit ask for a one-time code emailed to you.">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  · <SafetyCertificateOutlined /> Step-up
                </span>
              </Tooltip>
            )}
          </Pill>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Limit label="Daily amount" dimension={amount} format={formatCurrency} />

        {!compact && (
          <>
            <Limit label="Daily transactions" dimension={count} format={formatCount} />

            {perTransactionCap !== null && (
              <div
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, gap: 12 }}
              >
                <span style={{ color: mb.inkSoft }}>Max per transaction</span>
                <span style={{ color: mb.ink, fontWeight: 600 }}>
                  {formatCurrency(perTransactionCap)}
                </span>
              </div>
            )}

            <div style={{ fontSize: 12, color: mb.muted }}>
              Limits apply to outbound activity (withdrawals and outgoing transfers) and reset
              daily.
            </div>
          </>
        )}
      </div>
    </div>
  );
};
