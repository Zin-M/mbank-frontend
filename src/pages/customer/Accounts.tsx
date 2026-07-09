import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Form,
  InputNumber,
  message,
  Modal,
  Space,
  Spin,
  Typography,
} from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { transactionService } from '../../services/transactionService';
import type { Account } from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { AccountStatusTag, formatCurrency } from '../../components/transactionHelpers';

const { Title } = Typography;

type ActionKind = 'deposit' | 'withdraw';

export const Accounts: React.FC = () => {
  const [account, setAccount] = useState<Account | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [action, setAction] = useState<ActionKind | undefined>();
  const [submitting, setSubmitting] = useState(false);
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
    const hide = message.loading(action === 'deposit' ? 'Depositing…' : 'Withdrawing…', 0);

    try {
      if (action === 'deposit') {
        await transactionService.deposit(values.amount);
      } else {
        await transactionService.withdraw(values.amount);
      }

      hide();
      message.success(action === 'deposit' ? 'Deposit successful.' : 'Withdrawal successful.');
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
    <div>
      <Title level={2}>My Account</Title>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 24 }} />}

      <Spin spinning={loading}>
        <Card>
          <Descriptions bordered column={{ xs: 1, sm: 2 }}>
            <Descriptions.Item label="Account Number">
              {account?.accountNumber || '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              {account ? <AccountStatusTag status={account.status} /> : '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Available Balance" span={2}>
              {account ? formatCurrency(account.balance) : '—'}
            </Descriptions.Item>
          </Descriptions>

          <Space style={{ marginTop: 24 }}>
            <Button type="primary" icon={<ArrowDownOutlined />} onClick={() => openAction('deposit')}>
              Deposit
            </Button>
            <Button icon={<ArrowUpOutlined />} onClick={() => openAction('withdraw')}>
              Withdraw
            </Button>
          </Space>
        </Card>
      </Spin>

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
              autoFocus
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
