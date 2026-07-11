import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Card,
  Form,
  InputNumber,
  message,
  Modal,
  Space,
  Tag,
  Typography,
} from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { transactionService } from '../../services/transactionService';
import type { Account, TransactionResult } from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { AccountCard } from '../../components/AccountCard';
import { TransactionReceipt } from '../../components/TransactionReceipt';

const { Title, Text } = Typography;

type ActionKind = 'deposit' | 'withdraw';

const presetAmounts = [50, 100, 200, 500];

interface ActionTileProps {
  icon: React.ReactNode;
  label: string;
  hint: string;
  accent: string;
  onClick: () => void;
}

const ActionTile: React.FC<ActionTileProps> = ({ icon, label, hint, accent, onClick }) => (
  <Card
    hoverable
    onClick={onClick}
    styles={{ body: { padding: 18, display: 'flex', alignItems: 'center', gap: 14 } }}
    style={{ flex: 1, minWidth: 160 }}
  >
    <div
      style={{
        width: 46,
        height: 46,
        borderRadius: 12,
        background: `${accent}1a`,
        color: accent,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 20,
        flexShrink: 0,
      }}
    >
      {icon}
    </div>
    <div>
      <Text strong style={{ display: 'block', fontSize: 15 }}>
        {label}
      </Text>
      <Text type="secondary" style={{ fontSize: 12 }}>
        {hint}
      </Text>
    </div>
  </Card>
);

export const Accounts: React.FC = () => {
  const [account, setAccount] = useState<Account | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [action, setAction] = useState<ActionKind | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<TransactionResult | undefined>();
  const [receiptKind, setReceiptKind] = useState<ActionKind | undefined>();
  const [form] = Form.useForm<{ amount: number }>();

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError(undefined);

    try {
      setAccount(await transactionService.getAccount());
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your account details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const openAction = (kind: ActionKind) => {
    form.resetFields();
    setAction(kind);
  };

  const closeAction = () => {
    if (!submitting) {
      setAction(undefined);
    }
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (!action) {
      return;
    }

    setSubmitting(true);
    setReceipt(undefined);
    const hide = message.loading(action === 'deposit' ? 'Depositing…' : 'Withdrawing…', 0);

    try {
      const result =
        action === 'deposit'
          ? await transactionService.deposit(values.amount)
          : await transactionService.withdraw(values.amount);

      hide();
      const label = action === 'deposit' ? 'Deposit' : 'Withdrawal';
      message.success(result.replayed ? `${label} already processed.` : `${label} successful.`);
      setReceipt(result);
      setReceiptKind(action);
      setAction(undefined);
      await loadAccount();
    } catch (err) {
      hide();
      message.error(getErrorMessage(err, 'Transaction failed, please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <Title level={2} style={{ marginBottom: 20 }}>
        My Account
      </Title>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 20 }} />}

      <AccountCard account={account} loading={loading} />

      <div style={{ display: 'flex', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
        <ActionTile
          icon={<ArrowDownOutlined />}
          label="Deposit"
          hint="Add money to your account"
          accent="#3f8600"
          onClick={() => openAction('deposit')}
        />
        <ActionTile
          icon={<ArrowUpOutlined />}
          label="Withdraw"
          hint="Take money out"
          accent="#cf1322"
          onClick={() => openAction('withdraw')}
        />
      </div>

      {receipt && (
        <TransactionReceipt
          result={receipt}
          fallbackType={receiptKind === 'deposit' ? 'Deposit' : 'Withdrawal'}
        />
      )}

      <Modal
        title={action === 'deposit' ? 'Deposit Funds' : 'Withdraw Funds'}
        open={action !== undefined}
        onOk={handleSubmit}
        onCancel={closeAction}
        confirmLoading={submitting}
        okText={action === 'deposit' ? 'Deposit' : 'Withdraw'}
        maskClosable={false}
        destroyOnClose
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item
            name="amount"
            label="Amount"
            rules={[
              { required: true, message: 'Please enter an amount.' },
              {
                validator: (_, value) =>
                  typeof value === 'number' && value > 0
                    ? Promise.resolve()
                    : Promise.reject(new Error('Amount must be greater than 0.')),
              },
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              step={10}
              prefix="$"
              placeholder="0.00"
              size="large"
              autoFocus
            />
          </Form.Item>

          <Space wrap>
            {presetAmounts.map((amount) => (
              <Tag.CheckableTag
                key={amount}
                checked={false}
                onChange={() => form.setFieldsValue({ amount })}
                style={{ border: '1px solid #d9d9d9', padding: '4px 14px', fontSize: 14 }}
              >
                ${amount}
              </Tag.CheckableTag>
            ))}
          </Space>
        </Form>
      </Modal>
    </div>
  );
};
