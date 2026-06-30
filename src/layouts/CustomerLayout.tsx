
import { Layout, Menu, theme } from 'antd';
import { Outlet, Link, useLocation } from '@tanstack/react-router';

const { Header, Content, Footer } = Layout;

export const CustomerLayout: React.FC = () => {
  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();
  const location = useLocation();

  const menuItems = [
    {
      key: '/customer',
      label: <Link to="/customer">Home</Link>,
    },
    {
      key: '/customer/accounts',
      label: 'Accounts',
    },
    {
      key: '/customer/transfers',
      label: 'Transfers',
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', background: '#001529' }}>
        <div className="demo-logo" style={{ color: 'white', fontSize: '20px', fontWeight: 'bold', marginRight: '40px' }}>MBank</div>
        <Menu
          theme="dark"
          mode="horizontal"
          selectedKeys={[location.pathname]}
          items={menuItems}
          style={{ flex: 1, minWidth: 0 }}
        />
      </Header>
      <Content style={{ padding: '0 48px', marginTop: 24 }}>
        <div
          style={{
            background: colorBgContainer,
            minHeight: 280,
            padding: 24,
            borderRadius: borderRadiusLG,
          }}
        >
          <Outlet />
        </div>
      </Content>
      <Footer style={{ textAlign: 'center' }}>
        MBank Customer Portal ©{new Date().getFullYear()}
      </Footer>
    </Layout>
  );
};
