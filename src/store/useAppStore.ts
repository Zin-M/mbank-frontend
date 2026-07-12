import { create } from 'zustand'

interface CustomerInfo {
  id?: string;
  fullName: string;
  email: string;
}

interface ManagerInfo {
  id?: string;
  fullName: string;
  email: string;
  role: string;
}

interface AppState {
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
  userRole: 'customer' | 'manager' | null;
  setUserRole: (role: 'customer' | 'manager' | null) => void;

  // Runtime-only: true when the service is in maintenance. Kept in sync by the
  // status poll and flipped on early by a 503 from any customer request.
  maintenance: boolean;
  setMaintenance: (value: boolean) => void;

  // Auth tokens
  accessToken: string | null;
  refreshToken: string | null;
  customerInfo: CustomerInfo | null;
  managerInfo: ManagerInfo | null;

  setTokens: (accessToken: string, refreshToken: string) => void;
  setCustomerInfo: (info: CustomerInfo) => void;
  setManagerInfo: (info: ManagerInfo) => void;
  clearAuth: () => void;
}

// Hydrate from localStorage
const storedAccessToken = localStorage.getItem('accessToken');
const storedRefreshToken = localStorage.getItem('refreshToken');
const storedCustomerInfo = localStorage.getItem('customerInfo');
const storedManagerInfo = localStorage.getItem('managerInfo');
const storedUserRole = localStorage.getItem('userRole');

export const useAppStore = create<AppState>((set) => ({
  isSidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),

  userRole: (storedUserRole as 'customer' | 'manager' | null) ?? null,
  setUserRole: (role) => {
    if (role) {
      localStorage.setItem('userRole', role);
    } else {
      localStorage.removeItem('userRole');
    }
    set({ userRole: role });
  },

  maintenance: false,
  setMaintenance: (value) => set((state) => (state.maintenance === value ? state : { maintenance: value })),

  accessToken: storedAccessToken,
  refreshToken: storedRefreshToken,
  customerInfo: storedCustomerInfo ? JSON.parse(storedCustomerInfo) : null,
  managerInfo: storedManagerInfo ? JSON.parse(storedManagerInfo) : null,

  setTokens: (accessToken, refreshToken) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    set({ accessToken, refreshToken });
  },

  setCustomerInfo: (info) => {
    localStorage.setItem('customerInfo', JSON.stringify(info));
    set({ customerInfo: info });
  },

  setManagerInfo: (info) => {
    localStorage.setItem('managerInfo', JSON.stringify(info));
    set({ managerInfo: info });
  },

  clearAuth: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('customerInfo');
    localStorage.removeItem('managerInfo');
    localStorage.removeItem('userRole');
    set({
      accessToken: null,
      refreshToken: null,
      customerInfo: null,
      managerInfo: null,
      userRole: null,
    });
  },
}))
