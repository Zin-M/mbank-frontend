import { createRootRoute, createRoute, createRouter, redirect, Outlet } from '@tanstack/react-router';
import { ManagerLayout } from '../layouts/ManagerLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { ManagerDashboard } from '../pages/manager/Dashboard';
import { ManageUsers } from '../pages/manager/ManageUsers';
import { ManageCustomers } from '../pages/manager/ManageCustomers';
import { SystemSettings } from '../pages/manager/SystemSettings';
import { CustomerDashboard } from '../pages/customer/Dashboard';
import { Login } from '../pages/auth/Login';
import { ManagerLogin } from '../pages/auth/ManagerLogin';
import { VerifyOtp } from '../pages/auth/VerifyOtp';
import { useAppStore } from '../store/useAppStore';

// Root Route
export const rootRoute = createRootRoute({
  component: () => {
    return <Outlet />;
  },
});

// Index redirect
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
    throw redirect({ to: '/login' });
  }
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

const manageCustomersRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/customers',
  component: ManageCustomers,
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

// Build the route tree
const routeTree = rootRoute.addChildren([
  indexRoute,
  authRoute.addChildren([loginRoute, managerLoginRoute, verifyOtpRoute]),
  managerRoute.addChildren([managerDashboardRoute, manageUsersRoute, manageCustomersRoute, systemSettingsRoute]),
  customerRoute.addChildren([customerDashboardRoute]),
]);

// Create the router
export const router = createRouter({ routeTree });

// Register router for type safety
declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
