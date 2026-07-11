import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  message,
  Space,
  Tag,
  Typography,
} from 'antd';
import { SendOutlined, UserOutlined } from '@ant-design/icons';
import { transactionService } from '../../services/transactionService';
import type { Account, TransactionResult } from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { AccountCard } from '../../components/AccountCard';
import { TransactionReceipt } from '../../components/TransactionReceipt';

const { Title } = Typography;

const brandGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

const presetAmounts = [50, 100, 200, 500];

type TransferForm = {
  toAccountNumber: string;
  amount: number;
};

export const Transfers: React.FC = () => {
  const [account, setAccount] = useState<Account | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<TransactionResult | undefined>();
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
    setReceipt(undefined);
    const hide = message.loading('Sending transfer…', 0);

    try {
      const result = await transactionService.transfer(
        values.toAccountNumber.trim(),
        values.amount,
      );
      hide();
      message.success(result.replayed ? 'Transfer already processed.' : 'Transfer successful.');
      setReceipt(result);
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
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      <Title level={2} style={{ marginBottom: 20 }}>
        Send Money
      </Title>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 20 }} />}

      <AccountCard account={account} loading={loading} />

      <Card style={{ marginTop: 20 }} styles={{ body: { padding: 24 } }}>
        <Form form={form} layout="vertical" requiredMark={false} onFinish={handleSubmit}>
          <Form.Item
            name="toAccountNumber"
            label="Send to"
            rules={[{ required: true, message: 'Please enter the recipient account number.' }]}
          >
            <Input
              size="large"
              prefix={<UserOutlined style={{ color: 'rgba(0,0,0,0.35)' }} />}
              placeholder="Recipient account number"
            />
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
            <InputNumber
              style={{ width: '100%' }}
              size="large"
              min={0}
              step={10}
              prefix="$"
              placeholder="0.00"
            />
          </Form.Item>

          <Space wrap style={{ marginBottom: 20 }}>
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

          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              loading={submitting}
              block
              size="large"
              icon={<SendOutlined />}
              style={{ background: brandGradient, border: 'none', height: 48, fontWeight: 600 }}
            >
              Send Transfer
            </Button>
          </Form.Item>
        </Form>
      </Card>

      {receipt && <TransactionReceipt result={receipt} fallbackType="Transfer" />}
    </div>
  );
};
