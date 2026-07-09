import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  message,
  Spin,
  Statistic,
  Typography,
} from 'antd';
import { transactionService } from '../../services/transactionService';
import type { Account } from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { formatCurrency } from '../../components/transactionHelpers';

const { Title, Text } = Typography;

type TransferForm = {
  toAccountNumber: string;
  amount: number;
};

export const Transfers: React.FC = () => {
  const [account, setAccount] = useState<Account | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm<TransferForm>();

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

  const handleSubmit = async (values: TransferForm) => {
    setSubmitting(true);
    const hide = message.loading('Sending transfer…', 0);

    try {
      await transactionService.transfer(values.toAccountNumber.trim(), values.amount);
      hide();
      message.success('Transfer successful.');
      form.resetFields();
      await loadAccount();
    } catch (err) {
      hide();
      message.error(getErrorMessage(err, 'Transfer failed, please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <Title level={2}>Transfer Funds</Title>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 24 }} />}

      <Spin spinning={loading}>
        <Card style={{ maxWidth: 520 }}>
          <Statistic
            title="Available Balance"
            value={account ? formatCurrency(account.balance) : '—'}
            style={{ marginBottom: 24 }}
          />

          <Form form={form} layout="vertical" requiredMark={false} onFinish={handleSubmit}>
            <Form.Item
              name="toAccountNumber"
              label="Recipient Account Number"
              rules={[{ required: true, message: 'Please enter the recipient account number.' }]}
            >
              <Input placeholder="e.g. 109476410318" />
            </Form.Item>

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
              <InputNumber style={{ width: '100%' }} min={0} step={10} prefix="$" placeholder="0.00" />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" loading={submitting} block>
                Send Transfer
              </Button>
            </Form.Item>
          </Form>

          <Text type="secondary" style={{ display: 'block', marginTop: 16 }}>
            Your account number: {account?.accountNumber || '—'}
          </Text>
        </Card>
      </Spin>
    </div>
  );
};
