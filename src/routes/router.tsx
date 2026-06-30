import { createRootRoute, createRoute, createRouter, redirect } from '@tanstack/react-router';
import { ManagerLayout } from '../layouts/ManagerLayout';
import { CustomerLayout } from '../layouts/CustomerLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { ManagerDashboard } from '../pages/manager/Dashboard';
import { CustomerDashboard } from '../pages/customer/Dashboard';
import { Login } from '../pages/auth/Login';
import { useAppStore } from '../store/useAppStore';

// Root Route
export const rootRoute = createRootRoute({
  component: () => {
    return <></>; // We could add a global provider here if needed, but it's done in App.tsx
  },
});

// Index redirect
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    const role = useAppStore.getState().userRole;
    if (role === 'manager') {
      throw redirect({ to: '/manager' });
    }
    if (role === 'customer') {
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

// Manager Routes
const managerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/manager',
  component: ManagerLayout,
  beforeLoad: () => {
    const role = useAppStore.getState().userRole;
    if (role !== 'manager') {
      throw redirect({ to: '/login' });
    }
  }
});

const managerDashboardRoute = createRoute({
  getParentRoute: () => managerRoute,
  path: '/',
  component: ManagerDashboard,
});

// Customer Routes
const customerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/customer',
  component: CustomerLayout,
  beforeLoad: () => {
    const role = useAppStore.getState().userRole;
    if (role !== 'customer') {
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
  authRoute.addChildren([loginRoute]),
  managerRoute.addChildren([managerDashboardRoute]),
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
