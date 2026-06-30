import { create } from 'zustand'

interface AppState {
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
  userRole: 'customer' | 'manager' | null;
  setUserRole: (role: 'customer' | 'manager' | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  isSidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  userRole: null, // this could be populated upon login
  setUserRole: (role) => set({ userRole: role }),
}))
