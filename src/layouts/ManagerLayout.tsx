import {
  DashboardOutlined,
  UserOutlined,
  SettingOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { ProLayout } from '@ant-design/pro-components';
import { Outlet, useLocation, useNavigate, Link } from '@tanstack/react-router';
import { Dropdown } from 'antd';
import { useAppStore } from '../store/useAppStore';

export const ManagerLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { setUserRole } = useAppStore();

  const handleLogout = () => {
    setUserRole(null);
    navigate({ to: '/login' });
  };

  return (
    <div
      style={{
        height: '100vh',
      }}
    >
      <ProLayout
        title="MBank Admin"
        logo="https://gw.alipayobjects.com/zos/rmsportal/KDpgvguMpGfqaHPjicRK.svg"
        layout="mix"
        splitMenus={false}
        location={{
          pathname: location.pathname,
        }}
        route={{
          path: '/manager',
          routes: [
            {
              path: '/manager',
              name: 'Dashboard',
              icon: <DashboardOutlined />,
            },
            {
              path: '/manager/users',
              name: 'Manage Users',
              icon: <UserOutlined />,
            },
            {
              path: '/manager/settings',
              name: 'Settings',
              icon: <SettingOutlined />,
            },
          ],
        }}
        menuItemRender={(item, dom) => (
          <Link to={item.path || '/manager'}>{dom}</Link>
        )}
        avatarProps={{
          src: 'https://gw.alipayobjects.com/zos/antfincdn/efFD%24IOql2/weixintupian_20170331104822.jpg',
          size: 'small',
          title: 'Admin User',
          render: (_, dom) => {
            return (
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
                {dom}
              </Dropdown>
            );
          },
        }}
      >
        <div
          style={{
            minHeight: 'calc(100vh - 120px)',
          }}
        >
          <Outlet />
        </div>
      </ProLayout>
    </div>
  );
};
