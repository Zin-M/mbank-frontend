import { createContext, useContext, type ReactNode } from 'react';
import { useMonitorSocket } from './useMonitorSocket';

type MonitorState = ReturnType<typeof useMonitorSocket>;

const MonitorContext = createContext<MonitorState | null>(null);

// Owns the single Socket.IO connection for the whole manager area so the header
// alert bell and the dashboard share one stream (rather than each opening its
// own socket).
export const MonitorProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const monitor = useMonitorSocket();
  return <MonitorContext.Provider value={monitor}>{children}</MonitorContext.Provider>;
};

export const useMonitor = (): MonitorState => {
  const ctx = useContext(MonitorContext);
  if (!ctx) {
    throw new Error('useMonitor must be used within a MonitorProvider');
  }
  return ctx;
};
