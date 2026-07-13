import { useState } from 'react';
import { Alert, Button, Form, Input, Result, Typography, message } from 'antd';
import { LockOutlined, MailOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useNavigate } from '@tanstack/react-router';
import { authService } from '../../services/authService';
import type { AxiosError } from 'axios';

const { Title, Text } = Typography;

const errText = (err: unknown, fallback: string): string => {
  const error = err as AxiosError<{ error?: string; message?: string }>;
  return error.response?.data?.error || error.response?.data?.message || fallback;
};

type Step = 'request' | 'reset' | 'done';

export const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requestForm] = Form.useForm<{ email: string }>();
  const [resetForm] = Form.useForm<{ otp: string; newPassword: string; confirmPassword: string }>();

  const handleRequest = async (values: { email: string }) => {
    setLoading(true);
    setError(null);
    try {
      const trimmed = values.email.trim();
      await authService.forgotPassword({ email: trimmed });
      setEmail(trimmed);
      message.success('If that email is registered, a reset code is on its way.');
      setStep('reset');
    } catch (err) {
      setError(errText(err, 'Unable to send a reset code. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (values: { otp: string; newPassword: string }) => {
    setLoading(true);
    setError(null);
    try {
      await authService.resetPassword({
        email,
        otp: values.otp,
        newPassword: values.newPassword,
      });
      setStep('done');
    } catch (err) {
      setError(errText(err, 'Unable to reset your password. Check the code and try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setLoading(true);
    setError(null);
    try {
      await authService.forgotPassword({ email });
      message.success('A new reset code has been sent.');
    } catch (err) {
      setError(errText(err, 'Unable to resend the code.'));
    } finally {
      setLoading(false);
    }
  };

  if (step === 'done') {
    return (
      <div className="auth-card">
        <Result
          icon={<CheckCircleOutlined style={{ color: '#52c41a' }} />}
          title="Password reset"
          subTitle="Your password has been updated. You can now sign in with your new password."
          extra={(
            <Button
              type="primary"
              className="auth-submit-btn"
              onClick={() => navigate({ to: '/login' })}
              style={{ maxWidth: 200, margin: '0 auto' }}
            >
              Go to Sign In
            </Button>
          )}
        />
      </div>
    );
  }

  return (
    <div className="auth-card">
      <div className="auth-logo">
        <div className="auth-logo-icon">M</div>
      </div>
      <Title level={3} className="auth-title">Reset Password</Title>
      <p className="auth-subtitle">
        {step === 'request'
          ? 'Enter your email and we’ll send you a reset code'
          : 'Enter the code we emailed and choose a new password'}
      </p>

      {error && (
        <Alert
          message={error}
          type="error"
          showIcon
          closable
          onClose={() => setError(null)}
          style={{ marginBottom: 16, borderRadius: 10 }}
        />
      )}

      {step === 'request' ? (
        <Form form={requestForm} onFinish={handleRequest} layout="vertical" size="large" autoComplete="off">
          <Form.Item
            name="email"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Please enter a valid email' },
            ]}
          >
            <Input prefix={<MailOutlined style={{ color: '#bfbfbf' }} />} placeholder="Email address" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Button type="primary" htmlType="submit" block loading={loading} className="auth-submit-btn">
              Send reset code
            </Button>
          </Form.Item>
        </Form>
      ) : (
        <Form form={resetForm} onFinish={handleReset} layout="vertical" size="large" autoComplete="off">
          <p className="auth-subtitle" style={{ marginTop: 0, marginBottom: 8 }}>
            Code sent to <Text strong style={{ color: '#667eea' }}>{email}</Text>
          </p>
          <Form.Item
            name="otp"
            rules={[{ required: true, message: 'Please enter the 6-digit code' }, { len: 6, message: 'The code is 6 digits' }]}
          >
            <Input.OTP length={6} />
          </Form.Item>
          <Form.Item
            name="newPassword"
            rules={[
              { required: true, message: 'Please enter a new password' },
              { min: 8, message: 'Password must be at least 8 characters' },
            ]}
          >
            <Input.Password prefix={<LockOutlined style={{ color: '#bfbfbf' }} />} placeholder="New password (min 8 characters)" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Please confirm your new password' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Passwords do not match'));
                },
              }),
            ]}
          >
            <Input.Password prefix={<LockOutlined style={{ color: '#bfbfbf' }} />} placeholder="Confirm new password" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 8 }}>
            <Button type="primary" htmlType="submit" block loading={loading} className="auth-submit-btn">
              Reset password
            </Button>
          </Form.Item>
          <div style={{ textAlign: 'center' }}>
            <Button type="link" onClick={handleResend} disabled={loading} style={{ padding: 0 }}>
              Resend code
            </Button>
          </div>
        </Form>
      )}

      <div style={{ textAlign: 'center', marginTop: 12 }}>
        <Button type="link" onClick={() => navigate({ to: '/login' })} style={{ color: '#8c8c8c', fontSize: 13 }}>
          ← Back to Sign In
        </Button>
      </div>
    </div>
  );
};
