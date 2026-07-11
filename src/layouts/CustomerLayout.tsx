
import { useState } from 'react';
import { Layout, Menu, theme, Button, Dropdown, Grid, Drawer } from 'antd';
import { Outlet, Link, useLocation, useNavigate } from '@tanstack/react-router';
import { LogoutOutlined, MenuOutlined, UserOutlined } from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import { NotificationBell } from '../components/NotificationBell';
import { customerNotificationService } from '../services/notificationService';
import { useNotificationSignal } from '../hooks/useNotificationSignal';

const { Header, Content, Footer } = Layout;

export const CustomerLayout: React.FC = () => {
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();
  const location = useLocation();
  const navigate = useNavigate();
  const { clearAuth, customerInfo } = useAppStore();
  const notificationSignal = useNotificationSignal();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = () => {
    clearAuth();
    navigate({ to: '/login' });
  };

  const menuItems = [
    {
      key: '/customer',
      label: <Link to="/customer">Home</Link>,
    },
    {
      key: '/customer/accounts',
      label: <Link to="/customer/accounts">Accounts</Link>,
    },
    {
      key: '/customer/transfers',
      label: <Link to="/customer/transfers">Transfers</Link>,
    },
    {
      key: '/customer/transactions',
      label: <Link to="/customer/transactions">Transactions</Link>,
    },
    {
      key: '/customer/support',
      label: <Link to="/customer/support">Support</Link>,
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header
        style={{
          display: 'flex',
          alignItems: 'center',
          padding: isMobile ? '0 12px' : '0 24px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        {isMobile && (
          <Button
            type="text"
            icon={<MenuOutlined style={{ fontSize: 18 }} />}
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            style={{ color: 'white', marginRight: 8, flexShrink: 0 }}
          />
        )}
        <div
          className="demo-logo"
          style={{
            color: 'white',
            fontSize: '20px',
            fontWeight: 'bold',
            marginRight: isMobile ? 12 : 40,
            flexShrink: 0,
          }}
        >
          MBank
        </div>
        {!isMobile && (
          <Menu
            theme="dark"
            mode="horizontal"
            selectedKeys={[location.pathname]}
            items={menuItems}
            style={{ flex: 1, minWidth: 0, background: 'transparent' }}
          />
        )}
        {isMobile && <div style={{ flex: 1 }} />}
        <span style={{ display: 'flex', alignItems: 'center', marginRight: 12 }}>
          <NotificationBell
            service={customerNotificationService}
            signal={notificationSignal}
            iconColor="#fff"
          />
        </span>
        <Dropdown
          menu={{
            items: [
              {
                key: 'logout',
                icon: <LogoutOutlined />,
                label: 'Logout',
                onClick: handleLogout,
              },
            ],
          }}
        >
          <Button
            type="text"
            icon={<UserOutlined />}
            style={{ color: 'white', display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}
          >
            {!isMobile && (customerInfo?.fullName || 'Customer')}
          </Button>
        </Dropdown>
      </Header>
      <Content style={{ padding: isMobile ? '0 12px' : '0 48px', marginTop: isMobile ? 12 : 24 }}>
        <div
          style={{
            background: colorBgContainer,
            minHeight: 280,
            padding: isMobile ? 16 : 24,
            borderRadius: borderRadiusLG,
          }}
        >
          <Outlet />
        </div>
      </Content>
      <Footer style={{ textAlign: 'center' }}>
        MBank Customer Portal ©{new Date().getFullYear()}
      </Footer>

      <Drawer
        title="MBank"
        placement="left"
        open={isMobile && drawerOpen}
        onClose={() => setDrawerOpen(false)}
        styles={{ body: { padding: 0 } }}
      >
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={() => setDrawerOpen(false)}
          style={{ borderInlineEnd: 'none' }}
        />
      </Drawer>
    </Layout>
  );
};

