import { useState, useEffect, useRef, useCallback } from 'react';
import { Alert, Button, Input, Typography, message, Result } from 'antd';
import {
  SafetyOutlined,
  CheckCircleOutlined,
} from '@ant-design/icons';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { authService } from '../../services/authService';
import type { AxiosError } from 'axios';

const { Title, Text } = Typography;

const OTP_LENGTH = 6;
const RESEND_COOLDOWN = 60; // seconds

export const VerifyOtp: React.FC = () => {
  const navigate = useNavigate();
  const { email } = useSearch({ strict: false }) as { email?: string };

  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [verified, setVerified] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(RESEND_COOLDOWN);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const handleChange = (index: number, value: string) => {
    // Only allow digits
    const digit = value.replace(/\D/g, '').slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    // Auto-advance to next input
    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Auto-submit when all digits filled
    if (digit && index === OTP_LENGTH - 1) {
      const fullOtp = newOtp.join('');
      if (fullOtp.length === OTP_LENGTH) {
        handleVerify(fullOtp);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (pastedData.length === 0) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);

    // Focus the next empty field or the last filled one
    const nextIndex = Math.min(pastedData.length, OTP_LENGTH - 1);
    inputRefs.current[nextIndex]?.focus();

    // Auto-submit if all filled
    if (pastedData.length === OTP_LENGTH) {
      handleVerify(pastedData);
    }
  };

  const handleVerify = useCallback(async (otpCode: string) => {
    if (!email) {
      setOtpError('Email not found. Please register again.');
      return;
    }

    setVerifying(true);
    setOtpError(null);
    try {
      await authService.verifyOtp({ email, otp: otpCode });
      setVerified(true);
      message.success('Email verified successfully!');
    } catch (err) {
      const error = err as AxiosError<{ error?: string; message?: string }>;
      const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Invalid or expired OTP.';
      setOtpError(errorMsg);
      // Clear OTP on failure
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } finally {
      setVerifying(false);
    }
  }, [email]);

  const handleResend = async () => {
    if (!email) return;

    setResending(true);
    try {
      await authService.resendOtp({ email });
      message.success('OTP resent to your email!');
      setCountdown(RESEND_COOLDOWN);
      setOtp(Array(OTP_LENGTH).fill(''));
      inputRefs.current[0]?.focus();
    } catch (err) {
      const error = err as AxiosError<{ error?: string; message?: string }>;
      const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Failed to resend OTP.';
      setOtpError(errorMsg);
    } finally {
      setResending(false);
    }
  };

  // Success state
  if (verified) {
    return (
      <div className="auth-card">
        <Result
          icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
          title="Email Verified!"
          subTitle="Your account is pending approval. You'll be notified once it's activated."
          extra={
            <Button
              type="primary"
              className="auth-submit-btn"
              onClick={() => navigate({ to: '/login' })}
              style={{ maxWidth: 200, margin: '0 auto' }}
            >
              Go to Sign In
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="auth-card">
      <div className="otp-container">
        {/* Icon */}
        <div className="otp-icon">
          <SafetyOutlined />
        </div>

        <Title level={3} className="auth-title">
          Verify Your Email
        </Title>
        <p className="auth-subtitle" style={{ marginBottom: 4 }}>
          We sent a 6-digit code to
        </p>
        <Text strong style={{ color: '#667eea', fontSize: 14, display: 'block', marginBottom: 24 }}>
          {email || 'your email'}
        </Text>

        {/* Error Alert */}
        {otpError && (
          <Alert
            message={otpError}
            type="error"
            showIcon
            closable
            onClose={() => setOtpError(null)}
            style={{ marginBottom: 16, borderRadius: 10, width: '100%', textAlign: 'left' }}
          />
        )}

        {/* OTP Inputs */}
        <div className="otp-inputs" onPaste={handlePaste}>
          {otp.map((digit, index) => (
            <Input
              key={index}
              ref={(el) => {
                inputRefs.current[index] = el?.input ?? null;
              }}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              maxLength={1}
              disabled={verifying}
              style={{ caretColor: '#667eea' }}
            />
          ))}
        </div>

        {/* Verify button */}
        <Button
          type="primary"
          block
          loading={verifying}
          className="auth-submit-btn"
          disabled={otp.join('').length < OTP_LENGTH}
          onClick={() => handleVerify(otp.join(''))}
          style={{ marginTop: 8, marginBottom: 16 }}
        >
          Verify Email
        </Button>

        {/* Resend */}
        <div className="resend-section">
          {countdown > 0 ? (
            <span className="resend-timer">
              Resend code in <strong>{countdown}s</strong>
            </span>
          ) : (
            <Button
              type="link"
              onClick={handleResend}
              loading={resending}
              className="resend-link"
              style={{ padding: 0 }}
            >
              Resend verification code
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
