import { Skeleton, Typography, message } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import type { Account } from '../services/transactionService';
import { formatCurrency } from './transactionHelpers';

const { Text } = Typography;

const brandGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

// Groups the account number into blocks of four, card-number style.
const formatAccountNumber = (value?: string): string =>
  value ? value.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim() : '—';

interface AccountCardProps {
  account?: Account;
  loading?: boolean;
}

export const AccountCard: React.FC<AccountCardProps> = ({ account, loading }) => {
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
    <div
      style={{
        background: brandGradient,
        borderRadius: 18,
        padding: '24px 26px',
        color: '#fff',
        boxShadow: '0 12px 32px rgba(102,126,234,0.35)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Decorative depth circles */}
      <div
        style={{
          position: 'absolute',
          top: -60,
          right: -40,
          width: 180,
          height: 180,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.12)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -70,
          right: 40,
          width: 140,
          height: 140,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.08)',
        }}
      />

      <div style={{ position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 700, letterSpacing: 1.5, fontSize: 16 }}>MBank</span>
          {account && (
            <span
              style={{
                background: 'rgba(255,255,255,0.2)',
                borderRadius: 20,
                padding: '2px 12px',
                fontSize: 12,
                fontWeight: 500,
              }}
            >
              {account.status.replace(/_/g, ' ')}
            </span>
          )}
        </div>

        <div style={{ marginTop: 26 }}>
          <div style={{ opacity: 0.85, fontSize: 13 }}>Available balance</div>
          {loading && !account ? (
            <Skeleton.Button active style={{ width: 160, height: 40, marginTop: 6 }} />
          ) : (
            <div style={{ fontSize: 34, fontWeight: 700, lineHeight: 1.2 }}>
              {account ? formatCurrency(account.balance) : '—'}
            </div>
          )}
        </div>

        <div
          style={{
            marginTop: 22,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            fontFamily: 'monospace',
            fontSize: 17,
            letterSpacing: 2,
          }}
        >
          <span>{formatAccountNumber(account?.accountNumber)}</span>
          {account?.accountNumber && (
            <CopyOutlined
              onClick={copyNumber}
              style={{ cursor: 'pointer', fontSize: 14, opacity: 0.85 }}
              title="Copy account number"
            />
          )}
        </div>
        <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 11 }}>Account number</Text>
      </div>
    </div>
  );
};
