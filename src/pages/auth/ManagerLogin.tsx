import { useState } from 'react';
import { Alert, Button, Form, Input, Typography, message } from 'antd';
import {
  LockOutlined,
  MailOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons';
import { useNavigate } from '@tanstack/react-router';
import { useAppStore } from '../../store/useAppStore';
import { authService } from '../../services/authService';
import type { AxiosError } from 'axios';

const { Title } = Typography;

type ManagerLoginFormValues = {
  email: string;
  password: string;
};

export const ManagerLogin: React.FC = () => {
  const navigate = useNavigate();
  const { setUserRole, setTokens, setManagerInfo } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [form] = Form.useForm<ManagerLoginFormValues>();

  const handleLogin = async (values: ManagerLoginFormValues) => {
    setLoading(true);
    setLoginError(null);
    try {
      const response = await authService.managerLogin({
        email: values.email,
        password: values.password,
      });
      const { data } = response.data;
      setTokens(data.accessToken, data.refreshToken);
      if (data.manager) {
        setManagerInfo({
          id: data.manager.id,
          fullName: data.manager.fullName,
          email: data.manager.email,
          role: data.manager.role,
        });
      }
      setUserRole('manager');
      message.success('Logged in successfully!');
      navigate({ to: '/manager' });
    } catch (err) {
      const error = err as AxiosError<{ error?: string; message?: string }>;
      const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Login failed. Please check your credentials.';
      setLoginError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      {/* Logo */}
      <div className="auth-logo">
        <div
          className="auth-logo-icon"
          style={{ background: 'linear-gradient(135deg, #1d3557 0%, #457b9d 100%)' }}
        >
          <SafetyCertificateOutlined style={{ fontSize: 24 }} />
        </div>
      </div>
      <Title level={3} className="auth-title">
        MBank Admin
      </Title>
      <p className="auth-subtitle">
        Manager portal sign in
      </p>

      {loginError && (
        <Alert
          message={loginError}
          type="error"
          showIcon
          closable
          onClose={() => setLoginError(null)}
          style={{ marginBottom: 16, borderRadius: 10 }}
        />
      )}

      <Form
        form={form}
        name="manager-login"
        onFinish={handleLogin}
        autoComplete="off"
        layout="vertical"
        size="large"
      >
        <Form.Item
          name="email"
          rules={[
            { required: true, message: 'Please enter your email' },
            { type: 'email', message: 'Please enter a valid email' },
          ]}
        >
          <Input
            prefix={<MailOutlined style={{ color: '#bfbfbf' }} />}
            placeholder="Email address"
          />
        </Form.Item>

        <Form.Item
          name="password"
          rules={[
            { required: true, message: 'Please enter your password' },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
            placeholder="Password"
          />
        </Form.Item>

        <Form.Item style={{ marginBottom: 12 }}>
          <Button
            type="primary"
            htmlType="submit"
            block
            loading={loading}
            className="auth-submit-btn manager-theme"
          >
            Sign In
          </Button>
        </Form.Item>

        <div style={{ textAlign: 'center' }}>
          <Button
            type="link"
            onClick={() => navigate({ to: '/login' })}
            style={{ color: '#8c8c8c', fontSize: 13 }}
          >
            ← Back to Customer Login
          </Button>
        </div>
      </Form>
    </div>
  );
};
