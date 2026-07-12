import { Button, Col, Row, Typography } from 'antd';
import {
  ArrowRightOutlined,
  SendOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  LineChartOutlined,
} from '@ant-design/icons';
import { useNavigate } from '@tanstack/react-router';

const { Title, Paragraph, Text } = Typography;

const brandGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

const features = [
  {
    icon: <SendOutlined />,
    title: 'Instant transfers',
    description: 'Send money in seconds and save recipients for one-tap repeat transfers.',
  },
  {
    icon: <SafetyCertificateOutlined />,
    title: 'Step-up security',
    description: 'Large transactions are protected with an emailed one-time verification code.',
  },
  {
    icon: <TeamOutlined />,
    title: 'Saved recipients',
    description: 'Keep a trusted list of beneficiaries so you never retype an account number.',
  },
  {
    icon: <LineChartOutlined />,
    title: 'Track everything',
    description: 'See your balance, daily limits, and full transaction history at a glance.',
  },
];

export const Landing: React.FC = () => {
  const navigate = useNavigate();

  const goToLogin = () => navigate({ to: '/login' });

  return (
    <div style={{ minHeight: '100vh', background: '#f5f5f7', display: 'flex', flexDirection: 'column' }}>
      {/* Top bar */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px clamp(16px, 5vw, 64px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: brandGradient,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 18,
            }}
          >
            M
          </div>
          <Text strong style={{ fontSize: 20 }}>MBank</Text>
        </div>
        <Button type="text" onClick={goToLogin}>Sign In</Button>
      </header>

      {/* Hero */}
      <section
        style={{
          background: brandGradient,
          color: '#fff',
          padding: 'clamp(48px, 8vw, 96px) clamp(16px, 5vw, 64px)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'absolute', top: -80, right: -60, width: 260, height: 260, borderRadius: '50%', background: 'rgba(255,255,255,0.10)' }} />
        <div style={{ position: 'absolute', bottom: -100, left: -40, width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />

        <div style={{ maxWidth: 720, position: 'relative' }}>
          <Title style={{ color: '#fff', fontSize: 'clamp(32px, 5vw, 52px)', marginBottom: 16 }}>
            Banking that keeps up with you.
          </Title>
          <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 'clamp(16px, 2vw, 19px)', marginBottom: 32 }}>
            Open an account in minutes. Transfer, deposit, and track your money securely —
            all from one simple dashboard.
          </Paragraph>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Button
              size="large"
              onClick={goToLogin}
              style={{ background: '#fff', color: '#667eea', border: 'none', fontWeight: 600, height: 48, paddingInline: 28 }}
              icon={<ArrowRightOutlined />}
              iconPosition="end"
            >
              Get started
            </Button>
            <Button
              size="large"
              ghost
              onClick={goToLogin}
              style={{ height: 48, paddingInline: 28, fontWeight: 600 }}
            >
              Sign in
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ padding: 'clamp(40px, 6vw, 72px) clamp(16px, 5vw, 64px)', flex: 1 }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <Title level={2} style={{ textAlign: 'center', marginBottom: 8 }}>
            Everything you need to bank with confidence
          </Title>
          <Paragraph type="secondary" style={{ textAlign: 'center', fontSize: 16, marginBottom: 40 }}>
            Fast, secure, and built around your everyday money.
          </Paragraph>

          <Row gutter={[24, 24]}>
            {features.map((feature) => (
              <Col xs={24} sm={12} lg={6} key={feature.title}>
                <div
                  style={{
                    background: '#fff',
                    borderRadius: 16,
                    padding: 24,
                    height: '100%',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                  }}
                >
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: 'rgba(102,126,234,0.12)',
                      color: '#667eea',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      marginBottom: 16,
                    }}
                  >
                    {feature.icon}
                  </div>
                  <Title level={4} style={{ marginBottom: 8 }}>{feature.title}</Title>
                  <Text type="secondary">{feature.description}</Text>
                </div>
              </Col>
            ))}
          </Row>

          <div style={{ textAlign: 'center', marginTop: 48 }}>
            <Button
              type="primary"
              size="large"
              onClick={goToLogin}
              style={{ background: brandGradient, border: 'none', height: 48, paddingInline: 32, fontWeight: 600 }}
            >
              Open your account
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid #eee',
          padding: '20px clamp(16px, 5vw, 64px)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <Text type="secondary" style={{ fontSize: 13 }}>
          © {new Date().getFullYear()} MBank. All rights reserved.
        </Text>
        <Button type="link" style={{ color: '#8c8c8c', fontSize: 13 }} onClick={() => navigate({ to: '/manager/login' })}>
          Manager Login →
        </Button>
      </footer>
    </div>
  );
};
