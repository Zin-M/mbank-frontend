import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Form, Input, InputNumber, message } from 'antd';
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
import { TransactionReceipt } from '../../components/TransactionReceipt';
import { StepUpOtpModal } from '../../components/StepUpOtpModal';
import { BeneficiaryPicker } from '../../components/BeneficiaryPicker';
import { formatCurrency } from '../../components/transactionHelpers';
import { AmountChips } from '../../components/customer/primitives';
import { mb } from '../../theme/customer';

// Groups the account number into blocks of four, card-number style.
const formatAccountNumber = (value?: string): string =>
  value ? value.replace(/\s+/g, '').replace(/(.{4})/g, '$1 ').trim() : '—';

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

/** Send Money — transfers (design 4b). */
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
  const amount = Form.useWatch('amount', form);
  const recipient = Form.useWatch('toAccountNumber', form);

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
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <h1 className="mb-h1 mb-h1--redundant" style={{ marginBottom: 6 }}>
        Send Money
      </h1>
      <div className="mb-sub" style={{ marginBottom: 18 }}>
        Available balance{' '}
        <span style={{ color: mb.ink, fontWeight: 600 }}>
          {loading && !account ? '…' : account ? formatCurrency(account.balance) : '—'}
        </span>{' '}
        · from {formatAccountNumber(account?.accountNumber)}
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 20 }} />}

      <div className="mb-split">
        <div className="mb-card" style={{ flex: 1.4, minWidth: 0, padding: 24 }}>
          <Form form={form} layout="vertical" requiredMark={false} onFinish={handleSubmit}>
            <Form.Item
              name="toAccountNumber"
              label="Send to"
              rules={[{ required: true, message: 'Please enter the recipient account number.' }]}
            >
              <Input
                size="large"
                prefix={<UserOutlined style={{ color: mb.faint }} />}
                placeholder="Recipient account number"
              />
            </Form.Item>

            <Form.Item
              name="amount"
              label="Amount"
              style={{ marginBottom: 14 }}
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
                className="mb-amount"
                style={{ width: '100%' }}
                min={0}
                step={10}
                prefix="$"
                placeholder="0.00"
              />
            </Form.Item>

            <div style={{ marginBottom: 22 }}>
              <AmountChips
                value={typeof amount === 'number' ? amount : undefined}
                onSelect={(next) => form.setFieldsValue({ amount: next })}
              />
            </div>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                loading={submitting}
                block
                icon={<SendOutlined />}
                style={{
                  height: 50,
                  borderRadius: 14,
                  fontSize: 15,
                  fontWeight: 700,
                  border: 'none',
                  background: mb.gradient,
                  boxShadow: mb.ctaShadow,
                }}
              >
                Send Transfer
              </Button>
            </Form.Item>
          </Form>
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <BeneficiaryPicker
            selected={recipient}
            onSelect={(accountNumber) => {
              form.setFieldsValue({ toAccountNumber: accountNumber });
              message.success('Recipient filled in');
            }}
          />
        </div>
      </div>

      {receipt && (
        <div style={{ marginTop: 20 }}>
          <TransactionReceipt result={receipt} fallbackType="Transfer" />
        </div>
      )}

      <StepUpOtpModal
        open={stepUp !== undefined}
        description={
          stepUp
            ? `the transfer of ${formatCurrency(stepUp.amount)} to ${stepUp.toAccountNumber}`
            : undefined
        }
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
