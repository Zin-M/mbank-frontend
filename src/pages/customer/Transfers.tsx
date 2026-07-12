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
import {
  createIdempotencyKey,
  isStepUpOtpExpired,
  isStepUpOtpInvalid,
  isStepUpRequired,
  transactionService,
} from '../../services/transactionService';
import type { Account, TransactionResult } from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { AccountCard } from '../../components/AccountCard';
import { TransactionReceipt } from '../../components/TransactionReceipt';
import { StepUpOtpModal } from '../../components/StepUpOtpModal';
import { BeneficiaryPicker } from '../../components/BeneficiaryPicker';
import { formatCurrency } from '../../components/transactionHelpers';

const { Title } = Typography;

const brandGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

const presetAmounts = [50, 100, 200, 500];

type TransferForm = {
  toAccountNumber: string;
  amount: number;
};

// A transfer awaiting step-up verification (428): the retry must reuse the
// same Idempotency-Key and body, plus the emailed 6-digit code.
type PendingStepUp = {
  toAccountNumber: string;
  amount: number;
  idempotencyKey: string;
};

export const Transfers: React.FC = () => {
  const [account, setAccount] = useState<Account | undefined>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<TransactionResult | undefined>();
  const [stepUp, setStepUp] = useState<PendingStepUp | undefined>();
  const [stepUpError, setStepUpError] = useState<string | undefined>();
  const [stepUpSubmitting, setStepUpSubmitting] = useState(false);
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

  const finishSuccess = async (result: TransactionResult) => {
    message.success(result.replayed ? 'Transfer already processed.' : 'Transfer successful.');
    setReceipt(result);
    setStepUp(undefined);
    setStepUpError(undefined);
    form.resetFields();
    await loadAccount();
  };

  const handleSubmit = async (values: TransferForm) => {
    setSubmitting(true);
    setReceipt(undefined);
    const hide = message.loading('Sending transfer…', 0);

    const pending: PendingStepUp = {
      toAccountNumber: values.toAccountNumber.trim(),
      amount: values.amount,
      idempotencyKey: createIdempotencyKey(),
    };

    try {
      const result = await transactionService.transfer(
        pending.toAccountNumber,
        pending.amount,
        { idempotencyKey: pending.idempotencyKey },
      );
      hide();
      await finishSuccess(result);
    } catch (err) {
      hide();
      if (isStepUpRequired(err)) {
        // Soft limit: the backend emailed a 6-digit code — collect it and retry.
        setStepUpError(undefined);
        setStepUp(pending);
      } else {
        message.error(getErrorMessage(err, 'Transfer failed, please try again.'));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleStepUpSubmit = async (otp: string) => {
    if (!stepUp) {
      return;
    }
    setStepUpSubmitting(true);
    setStepUpError(undefined);

    try {
      const result = await transactionService.transfer(stepUp.toAccountNumber, stepUp.amount, {
        idempotencyKey: stepUp.idempotencyKey,
        stepUpOtp: otp,
      });
      await finishSuccess(result);
    } catch (err) {
      if (isStepUpOtpInvalid(err)) {
        setStepUpError('Invalid code — please check the email and try again.');
      } else if (isStepUpOtpExpired(err)) {
        setStepUpError('That code expired. Use “Resend code” to get a new one.');
      } else {
        setStepUp(undefined);
        message.error(getErrorMessage(err, 'Transfer failed, please try again.'));
      }
    } finally {
      setStepUpSubmitting(false);
    }
  };

  // Repeating the request WITHOUT stepUpOtp triggers a fresh 428 + new email
  // (the backend reuses the same code within its 60s cooldown).
  const handleStepUpResend = async () => {
    if (!stepUp) {
      return;
    }
    setStepUpSubmitting(true);
    setStepUpError(undefined);

    try {
      const result = await transactionService.transfer(stepUp.toAccountNumber, stepUp.amount, {
        idempotencyKey: stepUp.idempotencyKey,
      });
      // Limits may have reset since — if it just succeeds, finish normally.
      await finishSuccess(result);
    } catch (err) {
      if (isStepUpRequired(err)) {
        message.info('A verification code has been sent to your email.');
      } else {
        setStepUp(undefined);
        message.error(getErrorMessage(err, 'Transfer failed, please try again.'));
      }
    } finally {
      setStepUpSubmitting(false);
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

      <BeneficiaryPicker
        onSelect={(accountNumber) => {
          form.setFieldsValue({ toAccountNumber: accountNumber });
          message.success('Recipient filled in');
        }}
      />

      {receipt && <TransactionReceipt result={receipt} fallbackType="Transfer" />}

      <StepUpOtpModal
        open={stepUp !== undefined}
        description={stepUp ? `the transfer of ${formatCurrency(stepUp.amount)} to ${stepUp.toAccountNumber}` : undefined}
        submitting={stepUpSubmitting}
        error={stepUpError}
        onSubmit={handleStepUpSubmit}
        onResend={handleStepUpResend}
        onCancel={() => {
          setStepUp(undefined);
          setStepUpError(undefined);
        }}
      />
    </div>
  );
};
