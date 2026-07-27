import { useEffect, useState } from 'react';
import { Alert, Button, Form, Input, Select, Tabs, Typography, message } from 'antd';
import {
  UserOutlined,
  LockOutlined,
  MailOutlined,
  BankOutlined,
} from '@ant-design/icons';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useAppStore } from '../../store/useAppStore';
import { authService } from '../../services/authService';
import { branchService } from '../../services/branchService';
import type { Branch } from '../../services/branchService';
import type { AxiosError } from 'axios';

const { Title } = Typography;

type LoginFormValues = {
  email: string;
  password: string;
};

type RegisterFormValues = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  branchId: string;
};

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { setUserRole, setTokens, setCustomerInfo } = useAppStore();
  // The landing page's "Open account" CTAs arrive with ?tab=register.
  // `strict: false` keeps this decoupled from the route definition, which
  // already imports this component.
  const { tab } = useSearch({ strict: false }) as { tab?: string };
  const [activeTab, setActiveTab] = useState<string>(tab === 'register' ? 'register' : 'login');
  const [loginLoading, setLoginLoading] = useState(false);
  const [registerLoading, setRegisterLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loginForm] = Form.useForm<LoginFormValues>();
  const [registerForm] = Form.useForm<RegisterFormValues>();

  useEffect(() => {
    branchService
      .getPublicBranches()
      .then(setBranches)
      .catch(() => {
        /* the branch dropdown just stays empty if this fails */
      });
  }, []);

  const handleLogin = async (values: LoginFormValues) => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const response = await authService.login({
        email: values.email,
        password: values.password,
      });
      const { data } = response.data;
      setTokens(data.accessToken, data.refreshToken);
      if (data.customer) {
        setCustomerInfo({
          id: data.customer.id,
          fullName: data.customer.fullName,
          email: data.customer.email,
        });
      }
      setUserRole('customer');
      message.success('Logged in successfully!');
      navigate({ to: '/customer' });
    } catch (err) {
      const error = err as AxiosError<{ error?: string; message?: string }>;
      const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Login failed. Please check your credentials.';
      setLoginError(errorMsg);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (values: RegisterFormValues) => {
    setRegisterLoading(true);
    setRegisterError(null);
    try {
      await authService.register({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        branchId: values.branchId,
      });
      message.success('OTP sent to your email!');
      navigate({
        to: '/verify-otp',
        search: { email: values.email },
      });
    } catch (err) {
      const error = err as AxiosError<{ error?: string; message?: string }>;
      const errorMsg = error.response?.data?.error || error.response?.data?.message || 'Registration failed. Please try again.';
      setRegisterError(errorMsg);
    } finally {
      setRegisterLoading(false);
    }
  };

  return (
    <div className="auth-card">
      {/* Logo */}
      <div className="auth-logo">
        <div className="auth-logo-icon">M</div>
      </div>
      <Title level={3} className="auth-title">
        MBank
      </Title>
      <p className="auth-subtitle">
        {activeTab === 'login'
          ? 'Sign in to your account'
          : 'Create a new account'}
      </p>

      <Tabs
        activeKey={activeTab}
        onChange={(key) => {
          setActiveTab(key);
          setLoginError(null);
          setRegisterError(null);
        }}
        centered
        items={[
          {
            key: 'login',
            label: 'Sign In',
            children: (
              <>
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
                  form={loginForm}
                  name="login"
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

                <div style={{ textAlign: 'right', marginBottom: 16 }}>
                  <Button
                    type="link"
                    onClick={() => navigate({ to: '/forgot-password' })}
                    style={{ padding: 0, fontSize: 13 }}
                  >
                    Forgot password?
                  </Button>
                </div>

                <Form.Item style={{ marginBottom: 0 }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    block
                    loading={loginLoading}
                    className="auth-submit-btn"
                  >
                    Sign In
                  </Button>
                </Form.Item>
              </Form>
              </>
            ),
          },
          {
            key: 'register',
            label: 'Sign Up',
            children: (
              <>
                {registerError && (
                  <Alert
                    message={registerError}
                    type="error"
                    showIcon
                    closable
                    onClose={() => setRegisterError(null)}
                    style={{ marginBottom: 16, borderRadius: 10 }}
                  />
                )}
                <Form
                  form={registerForm}
                  name="register"
                  onFinish={handleRegister}
                  autoComplete="off"
                  layout="vertical"
                  size="large"
                >
                <Form.Item
                  name="fullName"
                  rules={[
                    { required: true, message: 'Please enter your full name' },
                    { min: 2, message: 'Name must be at least 2 characters' },
                  ]}
                >
                  <Input
                    prefix={<UserOutlined style={{ color: '#bfbfbf' }} />}
                    placeholder="Full name"
                  />
                </Form.Item>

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
                  name="branchId"
                  rules={[{ required: true, message: 'Please select your branch' }]}
                >
                  <Select
                    placeholder="Select your branch"
                    prefix={<BankOutlined style={{ color: '#bfbfbf' }} />}
                    showSearch
                    optionFilterProp="label"
                    notFoundContent={branches.length === 0 ? 'Loading branches…' : 'No branches found'}
                    options={branches.map((branch) => ({ label: branch.name, value: branch.id }))}
                  />
                </Form.Item>

                <Form.Item
                  name="password"
                  rules={[
                    { required: true, message: 'Please enter a password' },
                    { min: 8, message: 'Password must be at least 8 characters' },
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                    placeholder="Password (min 8 characters)"
                  />
                </Form.Item>

                <Form.Item
                  name="confirmPassword"
                  dependencies={['password']}
                  rules={[
                    { required: true, message: 'Please confirm your password' },
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (!value || getFieldValue('password') === value) {
                          return Promise.resolve();
                        }
                        return Promise.reject(
                          new Error('Passwords do not match'),
                        );
                      },
                    }),
                  ]}
                >
                  <Input.Password
                    prefix={<LockOutlined style={{ color: '#bfbfbf' }} />}
                    placeholder="Confirm password"
                  />
                </Form.Item>

                <Form.Item style={{ marginBottom: 0 }}>
                  <Button
                    type="primary"
                    htmlType="submit"
                    block
                    loading={registerLoading}
                    className="auth-submit-btn"
                  >
                    Create Account
                  </Button>
                </Form.Item>
              </Form>
              </>
            ),
          },
        ]}
      />
    </div>
  );
};
