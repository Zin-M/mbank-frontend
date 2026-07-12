import { useState } from 'react';
import { Alert, Button, Input, Modal, Space, Typography } from 'antd';
import { SafetyCertificateOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface StepUpOtpModalProps {
  open: boolean;
  // e.g. "Transfer of $60.00 to 104346767470"
  description?: string;
  submitting?: boolean;
  // Shown inside the modal (e.g. "Invalid step-up OTP")
  error?: string;
  onSubmit: (otp: string) => void;
  onResend: () => void;
  onCancel: () => void;
}

/**
 * Step-up verification dialog: shown when the backend answers 428 because a
 * transfer/withdrawal exceeds the tier's daily limit. The user enters the
 * 6-digit code emailed to them; the parent retries the original request with
 * the same Idempotency-Key plus `stepUpOtp`.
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
      title={(
        <Space>
          <SafetyCertificateOutlined style={{ color: '#faad14' }} />
          Verification required
        </Space>
      )}
      open={open}
      onCancel={() => {
        if (!submitting) {
          onCancel();
        }
      }}
      maskClosable={false}
      destroyOnClose
      footer={[
        <Button key="resend" onClick={onResend} disabled={submitting}>
          Resend code
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={submitting}
          disabled={otp.length !== 6}
          onClick={() => onSubmit(otp)}
        >
          Verify & continue
        </Button>,
      ]}
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Text>
          This exceeds your daily limit. Enter the 6-digit code we emailed you to confirm
          {description ? ` ${description}` : ' this transaction'}.
        </Text>

        {error && <Alert type="error" showIcon message={error} />}

        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <Input.OTP
            length={6}
            value={otp}
            onChange={setOtp}
            autoFocus
            disabled={submitting}
          />
        </div>

        <Text type="secondary" style={{ fontSize: 12 }}>
          Each code is single-use. If it expired, use “Resend code” to get a new one.
        </Text>
      </Space>
    </Modal>
  );
};
