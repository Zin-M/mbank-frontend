import { useState } from 'react';
import { Alert, Button, Input, Modal } from 'antd';
import { SafetyOutlined } from '@ant-design/icons';
import { mb } from '../theme/customer';

interface StepUpOtpModalProps {
  open: boolean;
  // e.g. "the transfer of $60.00 to 104346767470"
  description?: string;
  submitting?: boolean;
  // Shown inside the modal (e.g. "Invalid step-up OTP")
  error?: string;
  onSubmit: (otp: string) => void;
  onResend: () => void;
  onCancel: () => void;
}

/**
 * Step-up verification dialog (design 5f): shown when the backend answers 428
 * because a transfer/withdrawal exceeds the tier's daily limit. The user enters
 * the 6-digit code emailed to them; the parent retries the original request
 * with the same Idempotency-Key plus `stepUpOtp`.
 */
export const StepUpOtpModal: React.FC<StepUpOtpModalProps> = ({
  open,
  description,
  submitting,
  error,
  onSubmit,
  onResend,
  onCancel,
}) => {
  const [otp, setOtp] = useState('');

  return (
    <Modal
      // Reset the code once the dialog has fully closed, ready for a fresh open.
      afterClose={() => setOtp('')}
      rootClassName="mb-portal"
      open={open}
      onCancel={() => {
        if (!submitting) {
          onCancel();
        }
      }}
      width={420}
      centered
      maskClosable={false}
      destroyOnClose
      title={null}
      footer={null}
    >
      <div style={{ textAlign: 'center', padding: '8px 4px 4px' }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            margin: '0 auto 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 26,
            color: mb.brand,
            background: 'linear-gradient(135deg, rgba(102,126,234,0.14), rgba(118,75,162,0.14))',
          }}
        >
          <SafetyOutlined />
        </div>

        <div style={{ fontSize: 19, fontWeight: 700, color: mb.ink }}>Verification required</div>
        <div style={{ fontSize: 13, color: mb.muted, marginTop: 6, lineHeight: 1.5 }}>
          This exceeds your daily limit. Enter the 6-digit code we emailed you to confirm
          {description ? ` ${description}` : ' this transaction'}.
        </div>

        {error && (
          <Alert
            type="error"
            showIcon
            message={error}
            style={{ marginTop: 16, textAlign: 'left' }}
          />
        )}

        <div style={{ display: 'flex', justifyContent: 'center', padding: '22px 0' }}>
          <Input.OTP length={6} value={otp} onChange={setOtp} autoFocus disabled={submitting} />
        </div>

        <Button
          type="primary"
          block
          loading={submitting}
          disabled={otp.length !== 6}
          onClick={() => onSubmit(otp)}
          style={{
            height: 48,
            borderRadius: 14,
            fontSize: 15,
            fontWeight: 700,
            border: 'none',
            background: mb.gradient,
            boxShadow: mb.ctaShadow,
          }}
        >
          Verify &amp; continue
        </Button>

        <div style={{ marginTop: 14, fontSize: 13, color: mb.muted }}>
          Didn&rsquo;t get it?{' '}
          <button
            type="button"
            onClick={onResend}
            disabled={submitting}
            style={{
              border: 'none',
              background: 'none',
              padding: 0,
              font: 'inherit',
              fontWeight: 600,
              color: mb.brand,
              cursor: submitting ? 'not-allowed' : 'pointer',
            }}
          >
            Resend code
          </button>
        </div>

        <div style={{ marginTop: 10, fontSize: 12, color: mb.faint }}>
          Each code is single-use.
        </div>
      </div>
    </Modal>
  );
};
