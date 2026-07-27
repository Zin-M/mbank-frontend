import { useEffect, useMemo, useState } from 'react';
import { Alert, Empty, Spin } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, SendOutlined } from '@ant-design/icons';
import { Link, useNavigate } from '@tanstack/react-router';
import { transactionService } from '../../services/transactionService';
import type { Account, AccountLimits, Transaction } from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency } from '../../components/transactionHelpers';
import { StatementCard } from '../../components/StatementCard';
import { AccountLimitsCard } from '../../components/AccountLimitsCard';
import { AccountCard } from '../../components/AccountCard';
import { HeroButton, StatTile } from '../../components/customer/primitives';
import { CashFlowChart } from '../../components/customer/CashFlowChart';
import { TransactionRow } from '../../components/customer/TransactionRow';
import { buildCashFlow, summarizeMonth } from '../../utils/activitySummary';
import { mb } from '../../theme/customer';

// Enough history to cover both the month-to-date figures and the 7-day chart
// without a second round trip.
const SUMMARY_WINDOW = 100;

const greeting = (hour: number): string => {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

/** Home — the "3b" bento dashboard. */
export const CustomerDashboard: React.FC = () => {
  const { customerInfo } = useAppStore();
  const navigate = useNavigate();
  const [account, setAccount] = useState<Account | undefined>();
  const [limits, setLimits] = useState<AccountLimits | undefined>();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(undefined);

      try {
        const [accountData, limitsData, history] = await Promise.all([
          transactionService.getAccount(),
          // Limits are a nice-to-have panel — don't fail the page if it errors.
          transactionService.getLimits().catch(() => undefined),
          transactionService.listTransactions({ limit: SUMMARY_WINDOW }),
        ]);

        if (!active) {
          return;
        }

        setAccount(accountData);
        setLimits(limitsData);
        setTransactions(history.data);
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Unable to load your account details.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const month = useMemo(() => summarizeMonth(transactions), [transactions]);
  const cashFlow = useMemo(() => buildCashFlow(transactions), [transactions]);
  const recent = transactions.slice(0, 5);

  const firstName = (customerInfo?.fullName || 'there').trim().split(/\s+/)[0];

  return (
    <div>
      <h1 className="mb-h1" style={{ marginBottom: 18 }}>
        {greeting(new Date().getHours())}, {firstName} 👋
      </h1>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 20 }} />}

      <Spin spinning={loading}>
        <div className="mb-bento">
          <div className="mb-tall">
            <AccountCard
              account={account}
              loading={loading}
              fill
              balanceSize={42}
              gradient={mb.gradientTall}
              actions={
                <>
                  <HeroButton onClick={() => navigate({ to: '/customer/transfers' })}>
                    <SendOutlined /> Send money
                  </HeroButton>
                  <HeroButton
                    variant="ghost"
                    onClick={() => navigate({ to: '/customer/accounts' })}
                  >
                    <ArrowDownOutlined /> Deposit
                  </HeroButton>
                </>
              }
            />
          </div>

          <StatTile
            label={`Money in · ${month.monthLabel}`}
            value={`+${formatCurrency(month.credit)}`}
            valueColor={mb.pos}
            icon={<ArrowDownOutlined style={{ fontSize: 12 }} />}
            iconVariant="positive"
          />

          <StatTile
            label={`Money out · ${month.monthLabel}`}
            value={`−${formatCurrency(month.debit)}`}
            valueColor={mb.neg}
            icon={<ArrowUpOutlined style={{ fontSize: 12 }} />}
            iconVariant="negative"
          />

          <div className="mb-span2">
            <CashFlowChart days={cashFlow} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
            {limits && <AccountLimitsCard limits={limits} compact />}
            <StatementCard />
          </div>

          <div className="mb-span2 mb-card">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 4,
              }}
            >
              <span className="mb-card-title">Recent activity</span>
              <Link
                to="/customer/transactions"
                style={{ fontSize: 12, fontWeight: 600, color: mb.brand }}
              >
                View all
              </Link>
            </div>

            {recent.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="No transactions yet"
                style={{ margin: '18px 0' }}
              />
            ) : (
              recent.map((item, index) => (
                <TransactionRow
                  key={item.id}
                  item={item}
                  variant="compact"
                  last={index === recent.length - 1}
                />
              ))
            )}
          </div>
        </div>
      </Spin>
    </div>
  );
};
