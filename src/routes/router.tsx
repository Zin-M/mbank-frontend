import { createRootRoute, createRoute, createRouter, redirect, Outlet } from '@tanstack/react-router';
import { ManagerLayout } from '../layouts/ManagerLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { ManagerDashboard } from '../pages/manager/Dashboard';
import { ManageUsers } from '../pages/manager/ManageUsers';
import { ManageBranches } from '../pages/manager/ManageBranches';
import { AccountTiers } from '../pages/manager/AccountTiers';
import { ManageCustomers } from '../pages/manager/ManageCustomers';
import { PendingCustomers } from '../pages/manager/PendingCustomers';
import { ManageTransactions } from '../pages/manager/ManageTransactions';
import { SecurityAlerts } from '../pages/manager/SecurityAlerts';
import { AuditLogs } from '../pages/manager/AuditLogs';
import { Reports } from '../pages/manager/Reports';
import { SystemSettings } from '../pages/manager/SystemSettings';
import { Support as ManagerSupport } from '../pages/manager/Support';
import { CustomerDashboard } from '../pages/customer/Dashboard';
import { Accounts } from '../pages/customer/Accounts';
import { Transfers } from '../pages/customer/Transfers';
import { Transactions } from '../pages/customer/Transactions';
import { Support as CustomerSupport } from '../pages/customer/Support';
import { Login } from '../pages/auth/Login';
import { ManagerLogin } from '../pages/auth/ManagerLogin';
import { VerifyOtp } from '../pages/auth/VerifyOtp';
import { ForgotPassword } from '../pages/auth/ForgotPassword';
import { Landing } from '../pages/Landing';
import { Terms } from '../pages/Terms';
import { Privacy } from '../pages/Privacy';
import { MaintenanceGate } from '../components/MaintenanceGate';
import { useAppStore } from '../store/useAppStore';

// Root Route — gates the customer-facing app during maintenance and surfaces
// admin notices; the manager area stays reachable.
export const rootRoute = createRootRoute({
  component: () => {
    return (
      <MaintenanceGate>
        <Outlet />
      </MaintenanceGate>
    );
  },
});

// Index — public landing page for logged-out visitors; authenticated users are
// sent straight to their area.
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    const { userRole, accessToken } = useAppStore.getState();
    if (userRole === 'manager' && accessToken) {
      throw redirect({ to: '/manager' });
    }
    if (userRole === 'customer' && accessToken) {
      throw redirect({ to: '/customer' });
    }
  },
  component: Landing,
});

// Legal pages — public, reachable while signed in or out.
const termsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/terms',
  component: Terms,
});

const privacyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/privacy',
  component: Privacy,
});

// Auth Routes
const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'auth',
  component: AuthLayout,
});

const loginRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/login',
  component: Login,
  // `?tab=register` opens the sign-up form directly — the landing page's
  // "Open account" CTAs link straight to it. Optional, so plain
  // `navigate({ to: '/login' })` still lands on Sign In.
  validateSearch: (search: Record<string, unknown>): { tab?: 'register' } =>
    search.tab === 'register' ? { tab: 'register' } : {},
});

const managerLoginRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/manager/login',
  component: ManagerLogin,
});

const verifyOtpRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/verify-otp',
  component: VerifyOtp,
  validateSearch: (search: Record<string, unknown>) => ({
    email: (search.email as string) || '',
  }),
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/forgot-password',
  component: ForgotPassword,
});

// Manager Routes
const managerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/manager',
  component: ManagerLayout,
  beforeLoad: () => {
    const { userRole, accessToken } = useAppStore.getState();
    if (userRole !== 'manager' || !accessToken) {
      throw redirect({ to: '/manager/login' });
    }
  }
});

const managerDashboardRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/',
  component: ManagerDashboard,
});

const manageUsersRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/users',
  component: ManageUsers,
});

const manageBranchesRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/branches',
  component: ManageBranches,
});

const accountTiersRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/account-tiers',
  component: AccountTiers,
});

const manageCustomersRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/customers',
  component: ManageCustomers,
});

const pendingCustomersRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/customers/pending',
  component: PendingCustomers,
});

const manageTransactionsRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/transactions',
  component: ManageTransactions,
});

const securityAlertsRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/alerts',
  component: SecurityAlerts,
});

const auditLogsRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/audit-logs',
  component: AuditLogs,
});

const reportsRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/reports',
  component: Reports,
});

const managerSupportRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/support',
  component: ManagerSupport,
});

const systemSettingsRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/settings',
  component: SystemSettings,
});

// Customer Routes
const customerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/customer',
  component: CustomerLayout,
  beforeLoad: () => {
    const { userRole, accessToken } = useAppStore.getState();
    if (userRole !== 'customer' || !accessToken) {
      throw redirect({ to: '/login' });
    }
  }
});

const customerDashboardRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/',
  component: CustomerDashboard,
});

const customerAccountsRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/accounts',
  component: Accounts,
});

const customerTransfersRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/transfers',
  component: Transfers,
});

const customerTransactionsRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/transactions',
  component: Transactions,
});

const customerSupportRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/support',
  component: CustomerSupport,
});

// Build the route tree
const routeTree = rootRoute.addChildren([
  indexRoute,
  termsRoute,
  privacyRoute,
  authRoute.addChildren([loginRoute, managerLoginRoute, verifyOtpRoute, forgotPasswordRoute]),
  managerRoute.addChildren([managerDashboardRoute, manageUsersRoute, manageBranchesRoute, accountTiersRoute, manageCustomersRoute, pendingCustomersRoute, manageTransactionsRoute, securityAlertsRoute, auditLogsRoute, reportsRoute, managerSupportRoute, systemSettingsRoute]),
  customerRoute.addChildren([
    customerDashboardRoute,
    customerAccountsRoute,
    customerTransfersRoute,
    customerTransactionsRoute,
    customerSupportRoute,
  ]),
]);

// Create the router
export const router = createRouter({ routeTree });

// Register router for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
