import {
  DashboardOutlined,
  UserOutlined,
  TeamOutlined,
  SettingOutlined,
  LogoutOutlined,
  TransactionOutlined,
  AuditOutlined,
  CustomerServiceOutlined,
  UserAddOutlined,
  FileTextOutlined,
  ApartmentOutlined,
  SafetyOutlined,
  CrownOutlined,
} from '@ant-design/icons';
import { ProLayout } from '@ant-design/pro-components';
import { Outlet, useLocation, useNavigate, Link } from '@tanstack/react-router';
import { Dropdown } from 'antd';
import { useAppStore } from '../store/useAppStore';
import { MonitorProvider } from '../hooks/MonitorContext';
import { AlertBell } from '../components/AlertBell';

const superAdminRoles = new Set(['Admin', 'Super_Admin', 'SuperAdmin', 'SUPER_ADMIN']);

export const ManagerLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { clearAuth, managerInfo } = useAppStore();
  const isSuperAdmin = Boolean(managerInfo?.role && superAdminRoles.has(managerInfo.role));

  const handleLogout = () => {
    clearAuth();
    navigate({ to: '/manager/login' });
  };

  return (
    <MonitorProvider>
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
        actionsRender={() => [<AlertBell key="alerts" />]}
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
              path: '/manager/branches',
              name: 'Manage Branches',
              icon: <ApartmentOutlined />,
            },
            {
              path: '/manager/account-tiers',
              name: 'Account Tiers',
              icon: <CrownOutlined />,
            },
            {
              path: '/manager/customers',
              name: 'Manage Customers',
              icon: <TeamOutlined />,
            },
            {
              path: '/manager/customers/pending',
              name: 'Pending Approvals',
              icon: <UserAddOutlined />,
            },
            {
              path: '/manager/transactions',
              name: 'Transactions',
              icon: <TransactionOutlined />,
            },
            {
              path: '/manager/alerts',
              name: 'Security Alerts',
              icon: <SafetyOutlined />,
            },
            {
              path: '/manager/audit-logs',
              name: 'Audit Log',
              icon: <AuditOutlined />,
            },
            {
              path: '/manager/reports',
              name: 'Reports',
              icon: <FileTextOutlined />,
            },
            {
              path: '/manager/support',
              name: 'Support',
              icon: <CustomerServiceOutlined />,
            },
            ...(isSuperAdmin ? [{
              path: '/manager/settings',
              name: 'Settings',
              icon: <SettingOutlined />,
            }] : []),
          ],
        }}
        menuItemRender={(item, dom) => (
          <Link to={item.path || '/manager'}>{dom}</Link>
        )}
        avatarProps={{
          src: 'https://gw.alipayobjects.com/zos/antfincdn/efFD%24IOql2/weixintupian_20170331104822.jpg',
          size: 'small',
          title: managerInfo?.fullName || 'Admin User',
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
    </MonitorProvider>
  );
};
