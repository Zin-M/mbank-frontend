
import { Layout } from 'antd';
import { Outlet } from '@tanstack/react-router';

const { Content } = Layout;

export const AuthLayout: React.FC = () => {
  return (
    <Layout style={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#f0f2f5' }}>
      <Content style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%' }}>
        <Outlet />
      </Content>
    </Layout>
  );
};
