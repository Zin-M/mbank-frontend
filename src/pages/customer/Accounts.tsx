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
import { formatCurrency } from '../../components/transactionHelpers';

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
  // A withdrawal awaiting step-up verification (428): the retry must reuse the
  // same Idempotency-Key and amount, plus the emailed 6-digit code.
  const [stepUp, setStepUp] = useState<{ amount: number; idempotencyKey: string } | undefined>();
  const [stepUpError, setStepUpError] = useState<string | undefined>();
  const [stepUpSubmitting, setStepUpSubmitting] = useState(false);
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

  const finishSuccess = async (result: TransactionResult, kind: ActionKind) => {
    const label = kind === 'deposit' ? 'Deposit' : 'Withdrawal';
    message.success(result.replayed ? `${label} already processed.` : `${label} successful.`);
    setReceipt(result);
    setReceiptKind(kind);
    setAction(undefined);
    setStepUp(undefined);
    setStepUpError(undefined);
    await loadAccount();
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (!action) {
      return;
    }

    setSubmitting(true);
    setReceipt(undefined);
    const hide = message.loading(action === 'deposit' ? 'Depositing…' : 'Withdrawing…', 0);
    const idempotencyKey = createIdempotencyKey();

    try {
      const result =
        action === 'deposit'
          ? await transactionService.deposit(values.amount)
          : await transactionService.withdraw(values.amount, { idempotencyKey });

      hide();
      await finishSuccess(result, action);
    } catch (err) {
      hide();
      if (action === 'withdraw' && isStepUpRequired(err)) {
        // Soft limit: the backend emailed a 6-digit code — collect it and retry.
        setStepUpError(undefined);
        setStepUp({ amount: values.amount, idempotencyKey });
        setAction(undefined);
      } else {
        message.error(getErrorMessage(err, 'Transaction failed, please try again.'));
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
      const result = await transactionService.withdraw(stepUp.amount, {
        idempotencyKey: stepUp.idempotencyKey,
        stepUpOtp: otp,
      });
      await finishSuccess(result, 'withdraw');
    } catch (err) {
      if (isStepUpOtpInvalid(err)) {
        setStepUpError('Invalid code — please check the email and try again.');
      } else if (isStepUpOtpExpired(err)) {
        setStepUpError('That code expired. Use “Resend code” to get a new one.');
      } else {
        setStepUp(undefined);
        message.error(getErrorMessage(err, 'Withdrawal failed, please try again.'));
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
      const result = await transactionService.withdraw(stepUp.amount, {
        idempotencyKey: stepUp.idempotencyKey,
      });
      // Limits may have reset since — if it just succeeds, finish normally.
      await finishSuccess(result, 'withdraw');
    } catch (err) {
      if (isStepUpRequired(err)) {
        message.info('A verification code has been sent to your email.');
      } else {
        setStepUp(undefined);
        message.error(getErrorMessage(err, 'Withdrawal failed, please try again.'));
      }
    } finally {
      setStepUpSubmitting(false);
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

      <StepUpOtpModal
        open={stepUp !== undefined}
        description={stepUp ? `the withdrawal of ${formatCurrency(stepUp.amount)}` : undefined}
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
