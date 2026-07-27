import { Dropdown, Grid } from 'antd';
import { Outlet, Link, useLocation, useNavigate } from '@tanstack/react-router';
import {
  CreditCardOutlined,
  CustomerServiceOutlined,
  HomeOutlined,
  LogoutOutlined,
  SwapOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../store/useAppStore';
import { NotificationBell } from '../components/NotificationBell';
import { customerNotificationService } from '../services/notificationService';
import { useNotificationSignal } from '../hooks/useNotificationSignal';
import { mb } from '../theme/customer';
import '../styles/customer.css';

/**
 * Customer shell in the "3b" design language: white top nav with pill tabs on
 * an #f4f5f9 canvas. On phones the pill nav becomes a bottom tab bar and the
 * top bar collapses to logo + screen title (design 5a–5d).
 */

type NavItem = {
  to: string;
  /** Desktop pill label. */
  label: string;
  /** Bottom-tab label — shorter where the pill label doesn't fit. */
  shortLabel?: string;
  icon: React.ReactNode;
};

const navItems: NavItem[] = [
  { to: '/customer', label: 'Home', icon: <HomeOutlined /> },
  { to: '/customer/accounts', label: 'Accounts', icon: <CreditCardOutlined /> },
  { to: '/customer/transfers', label: 'Transfers', icon: <SwapOutlined /> },
  {
    to: '/customer/transactions',
    label: 'Transactions',
    shortLabel: 'Activity',
    icon: <UnorderedListOutlined />,
  },
  { to: '/customer/support', label: 'Support', icon: <CustomerServiceOutlined /> },
];

// Titles for the mobile top bar — the pill nav that would otherwise name the
// screen is off-screen there.
const mobileTitles: Record<string, string> = {
  '/customer': 'Home',
  '/customer/accounts': 'My Account',
  '/customer/transfers': 'Send Money',
  '/customer/transactions': 'Activity',
  '/customer/support': 'Support',
};

const initialOf = (name?: string): string => name?.trim().charAt(0).toUpperCase() || 'C';

export const CustomerLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { clearAuth, customerInfo } = useAppStore();
  const notificationSignal = useNotificationSignal();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;

  const handleLogout = () => {
    clearAuth();
    navigate({ to: '/login' });
  };

  const isActive = (to: string) =>
    to === '/customer' ? location.pathname === to : location.pathname.startsWith(to);

  const fullName = customerInfo?.fullName || 'Customer';

  const userMenu = {
    items: [
      { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', onClick: handleLogout },
    ],
  };

  const bell = (
    <NotificationBell
      service={customerNotificationService}
      signal={notificationSignal}
      iconColor={mb.inkSoft}
    />
  );

  return (
    <div className="mb-customer">
      {isMobile ? (
        <header className="mb-mobile-bar">
          <div className="mb-logo">M</div>
          <span className="mb-mobile-title">
            {mobileTitles[location.pathname] ?? 'MBank'}
          </span>
          {bell}
          <Dropdown menu={userMenu} trigger={['click']}>
            <button type="button" className="mb-avatar" style={{ width: 30, height: 30, fontSize: 13 }}>
              {initialOf(customerInfo?.fullName)}
            </button>
          </Dropdown>
        </header>
      ) : (
        <header className="mb-topbar">
          <Link to="/customer" className="mb-wordmark">
            <div className="mb-logo">M</div>
            <span>MBank</span>
          </Link>

          <nav className="mb-tabs">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`mb-tab${isActive(item.to) ? ' is-active' : ''}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="mb-iconbtn">{bell}</div>

          <Dropdown menu={userMenu} trigger={['click']}>
            <button type="button" className="mb-userbtn">
              <span className="mb-avatar">{initialOf(customerInfo?.fullName)}</span>
              <span className="mb-username">{fullName}</span>
            </button>
          </Dropdown>
        </header>
      )}

      <main className="mb-content">
        <Outlet />
      </main>

      {isMobile ? (
        <nav className="mb-tabbar">
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={isActive(item.to) ? 'is-active' : undefined}
            >
              {item.icon}
              <span>{item.shortLabel ?? item.label}</span>
            </Link>
          ))}
        </nav>
      ) : (
        <footer className="mb-footer">MBank Customer Portal ©{new Date().getFullYear()}</footer>
      )}
    </div>
  );
};
