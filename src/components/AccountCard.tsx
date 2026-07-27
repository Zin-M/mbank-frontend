import { Skeleton, message } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import type { Account } from '../services/transactionService';
import { formatCurrency } from './transactionHelpers';

// Groups the account number into blocks of four, card-number style.
const formatAccountNumber = (value?: string): string =>
  value ? value.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim() : '—';

interface AccountCardProps {
  account?: Account;
  loading?: boolean;
  /** Buttons pinned along the bottom of the hero (Deposit / Withdraw / Send). */
  actions?: React.ReactNode;
  /** Stretch to the height of the grid cell and push `actions` to the bottom. */
  fill?: boolean;
  /** Size of the balance figure — 38 on My Account, 42 on the home bento. */
  balanceSize?: number;
  gradient?: string;
}

/**
 * The gradient balance hero (design 3b / 4a): available balance, status pill
 * and the copyable account number, with optional actions along the bottom.
 */
export const AccountCard: React.FC<AccountCardProps> = ({
  account,
  loading,
  actions,
  fill,
  balanceSize = 38,
  gradient,
}) => {
  const copyNumber = () => {
    if (!account?.accountNumber) {
      return;
    }
    navigator.clipboard
      ?.writeText(account.accountNumber)
      .then(() => message.success('Account number copied'))
      .catch(() => undefined);
  };

  return (
    <div className="mb-hero" style={{ background: gradient, height: fill ? '100%' : undefined }}>
      <div className="mb-hero-orb" style={{ top: -50, right: -30, width: 180, height: 180 }} />
      <div
        className="mb-hero-orb"
        style={{
          bottom: -60,
          left: -30,
          width: 200,
          height: 200,
          background: 'rgba(255,255,255,0.08)',
        }}
      />

      <div
        style={{
          position: 'relative',
          height: fill ? '100%' : undefined,
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}
        >
          <span style={{ opacity: 0.85, fontSize: 13 }}>Available balance</span>
          {account && (
            <span
              style={{
                background: 'rgba(255,255,255,0.2)',
                borderRadius: 20,
                padding: '3px 12px',
                fontSize: 12,
                whiteSpace: 'nowrap',
              }}
            >
              {account.status.replace(/_/g, ' ')}
            </span>
          )}
        </div>

        {loading && !account ? (
          <Skeleton.Button active style={{ width: 200, height: 44, marginTop: 8 }} />
        ) : (
          <div
            style={{
              fontSize: balanceSize,
              fontWeight: 700,
              letterSpacing: -1,
              lineHeight: 1.15,
              marginTop: 6,
            }}
          >
            {account ? formatCurrency(account.balance) : '—'}
          </div>
        )}

        <div
          style={{
            fontFamily: 'monospace',
            fontSize: 14,
            letterSpacing: 2,
            opacity: 0.9,
            marginTop: 4,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span>{formatAccountNumber(account?.accountNumber)}</span>
          {account?.accountNumber && (
            <CopyOutlined
              onClick={copyNumber}
              style={{ cursor: 'pointer', fontSize: 13, opacity: 0.75 }}
              title="Copy account number"
            />
          )}
        </div>

        {actions && (
          <div
            style={{
              display: 'flex',
              gap: 10,
              marginTop: fill ? 'auto' : 22,
              paddingTop: fill ? 22 : 0,
            }}
          >
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};
