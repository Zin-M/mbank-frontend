import { useEffect, useState } from 'react';
import {
  Alert,
  Card,
  Col,
  Empty,
  List,
  Row,
  Space,
  Spin,
  Statistic,
  Typography,
} from 'antd';
import { Link } from '@tanstack/react-router';
import { transactionService } from '../../services/transactionService';
import type { Account, AccountLimits, Transaction } from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { useAppStore } from '../../store/useAppStore';
import {
  AccountStatusTag,
  formatCurrency,
  isCredit,
  TransactionStatusTag,
  TransactionTypeTag,
} from '../../components/transactionHelpers';
import { StatementCard } from '../../components/StatementCard';
import { AccountLimitsCard } from '../../components/AccountLimitsCard';

const { Title, Text } = Typography;

export const CustomerDashboard: React.FC = () => {
  const { customerInfo } = useAppStore();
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
          transactionService.listTransactions({ limit: 5 }),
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

  return (
    <div>
      <Title level={2}>Welcome back, {customerInfo?.fullName || 'Customer'}!</Title>

      {error && (
        <Alert type="error" message={error} showIcon style={{ marginBottom: 24 }} />
      )}

      <Spin spinning={loading}>
        <Row gutter={[24, 24]} style={{ marginTop: 8 }}>
          <Col xs={24} md={12}>
            <Card>
              <Statistic
                title="Available Balance"
                value={account ? formatCurrency(account.balance) : '—'}
              />
            </Card>
          </Col>
          <Col xs={24} md={12}>
            <Card>
              <Space direction="vertical" size={4}>
                <Text type="secondary">Account Number</Text>
                <Text strong style={{ fontSize: 18 }}>
                  {account?.accountNumber || '—'}
                </Text>
                {account && <AccountStatusTag status={account.status} />}
              </Space>
            </Card>
          </Col>
        </Row>

        <AccountLimitsCard limits={limits} />

        <Card
          title="Recent Activity"
          style={{ marginTop: 24 }}
          extra={<Link to="/customer/transactions">View all</Link>}
        >
          {transactions.length === 0 ? (
            <Empty description="No transactions yet" />
          ) : (
            <List
              dataSource={transactions}
              renderItem={(item) => (
                <List.Item
                  extra={(
                    <Text strong style={{ color: isCredit(item.type) ? '#3f8600' : '#cf1322' }}>
                      {isCredit(item.type) ? '+' : '-'}
                      {formatCurrency(item.amount)}
                    </Text>
                  )}
                >
                  <List.Item.Meta
                    title={<TransactionTypeTag type={item.type} />}
                    description={item.createdAt ? new Date(item.createdAt).toLocaleString() : undefined}
                  />
                  <TransactionStatusTag status={item.status} />
                </List.Item>
              )}
            />
          )}
        </Card>

        <StatementCard />
      </Spin>
    </div>
  );
};
