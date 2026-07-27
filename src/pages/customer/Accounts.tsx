import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Form, InputNumber, Modal, message } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import {
  createIdempotencyKey,
  isStepUpOtpExpired,
  isStepUpOtpInvalid,
  isStepUpRequired,
  transactionService,
} from '../../services/transactionService';
import type {
  Account,
  AccountLimits,
  Transaction,
  TransactionResult,
} from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { AccountCard } from '../../components/AccountCard';
import { AccountLimitsCard } from '../../components/AccountLimitsCard';
import { TransactionReceipt } from '../../components/TransactionReceipt';
import { StepUpOtpModal } from '../../components/StepUpOtpModal';
import { formatCurrency } from '../../components/transactionHelpers';
import { AmountChips, HeroButton, IconTile, StatTile } from '../../components/customer/primitives';
import { summarizeMonth } from '../../utils/activitySummary';
import { mb } from '../../theme/customer';

type ActionKind = 'deposit' | 'withdraw';

const SUMMARY_WINDOW = 100;

/** My Account — deposit & withdraw (design 4a, modal 5e). */
export const Accounts: React.FC = () => {
  const [account, setAccount] = useState<Account | undefined>();
  const [limits, setLimits] = useState<AccountLimits | undefined>();
  const [history, setHistory] = useState<Transaction[]>([]);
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
  const amount = Form.useWatch('amount', form);

  const loadAccount = useCallback(async () => {
    setLoading(true);
    setError(undefined);

    try {
      const [accountData, limitsData, list] = await Promise.all([
        transactionService.getAccount(),
        transactionService.getLimits().catch(() => undefined),
        transactionService.listTransactions({ limit: SUMMARY_WINDOW }).catch(() => undefined),
      ]);
      setAccount(accountData);
      setLimits(limitsData);
      setHistory(list?.data ?? []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your account details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccount();
  }, [loadAccount]);

  const month = useMemo(() => summarizeMonth(history), [history]);

  // Before the user does anything, the receipt card shows their latest
  // transaction (design 4a's "Last deposit · successful").
  const shownReceipt: TransactionResult | undefined =
    receipt ?? (history[0] ? { transaction: history[0], replayed: false } : undefined);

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

  const isDeposit = action === 'deposit';
  const actionLabel = isDeposit ? 'Deposit' : 'Withdraw';

  return (
    <div style={{ maxWidth: 860, margin: '0 auto' }}>
      <h1 className="mb-h1 mb-h1--redundant" style={{ marginBottom: 18 }}>
        My Account
      </h1>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 20 }} />}

      <div className="mb-split">
        <div style={{ flex: 1.5, minWidth: 0 }}>
          <AccountCard
            account={account}
            loading={loading}
            actions={
              <>
                <HeroButton solidColor={mb.pos} onClick={() => openAction('deposit')}>
                  <ArrowDownOutlined /> Deposit
                </HeroButton>
                <HeroButton variant="ghost" onClick={() => openAction('withdraw')}>
                  <ArrowUpOutlined /> Withdraw
                </HeroButton>
              </>
            }
          />
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          <StatTile
            label={`Money in · ${month.monthLabel}`}
            value={formatCurrency(month.credit)}
            icon={<ArrowDownOutlined style={{ fontSize: 12 }} />}
            iconVariant="positive"
          />
          <StatTile
            label={`Money out · ${month.monthLabel}`}
            value={formatCurrency(month.debit)}
            icon={<ArrowUpOutlined style={{ fontSize: 12 }} />}
            iconVariant="negative"
          />
        </div>
      </div>

      <div className="mb-split" style={{ marginTop: 20 }}>
        {limits && (
          <div style={{ flex: 1, minWidth: 0 }}>
            <AccountLimitsCard limits={limits} />
          </div>
        )}
        {shownReceipt && (
          <div style={{ flex: 1.3, minWidth: 0 }}>
            <TransactionReceipt
              result={shownReceipt}
              fallbackType={
                receiptKind ? (receiptKind === 'deposit' ? 'Deposit' : 'Withdrawal') : undefined
              }
            />
          </div>
        )}
      </div>

      {/* Deposit / withdraw (design 5e) */}
      <Modal
        rootClassName="mb-portal"
        title={
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 17,
              fontWeight: 700,
              color: mb.ink,
            }}
          >
            <IconTile variant={isDeposit ? 'positive' : 'negative'} size={32} radius={10}>
              {isDeposit ? <ArrowDownOutlined /> : <ArrowUpOutlined />}
            </IconTile>
            {actionLabel} Funds
          </span>
        }
        open={action !== undefined}
        onOk={handleSubmit}
        onCancel={closeAction}
        confirmLoading={submitting}
        okText={
          typeof amount === 'number' && amount > 0
            ? `${actionLabel} ${formatCurrency(amount)}`
            : actionLabel
        }
        cancelText="Cancel"
        width={420}
        centered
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
              className="mb-amount"
              style={{ width: '100%' }}
              min={0}
              step={10}
              prefix="$"
              placeholder="0.00"
              autoFocus
            />
          </Form.Item>

          <AmountChips
            value={typeof amount === 'number' ? amount : undefined}
            onSelect={(next) => form.setFieldsValue({ amount: next })}
          />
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
