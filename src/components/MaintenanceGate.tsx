import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Button, Typography } from 'antd';
import { ToolOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { statusService } from '../services/statusService';
import { useAppStore } from '../store/useAppStore';

const { Title, Paragraph } = Typography;

// Poll cadence for the public status endpoint (spec: 30–60s).
const POLL_MS = 45_000;

const DEFAULT_MESSAGE =
  'MBank is temporarily down for maintenance. We will be back shortly — thanks for your patience.';

const brandGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

const MaintenanceScreen: React.FC<{ message?: string }> = ({ message }) => {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: '100vh',
        background: brandGradient,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <div style={{ maxWidth: 480 }}>
        <div
          style={{
            width: 76,
            height: 76,
            borderRadius: 20,
            background: 'rgba(255,255,255,0.18)',
            color: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 36,
            margin: '0 auto 24px',
          }}
        >
          <ToolOutlined />
        </div>
        <Title style={{ color: '#fff', marginBottom: 12 }}>We’ll be right back</Title>
        <Paragraph style={{ color: 'rgba(255,255,255,0.9)', fontSize: 16 }}>
          {message?.trim() || DEFAULT_MESSAGE}
        </Paragraph>
        <Button
          type="text"
          onClick={() => navigate({ to: '/manager/login' })}
          style={{ color: 'rgba(255,255,255,0.85)', marginTop: 8 }}
        >
          Staff login →
        </Button>
      </div>
    </div>
  );
};

/**
 * Gates the customer-facing app behind a maintenance screen when the service is
 * in maintenance, and shows admin notices as a dismissible banner otherwise.
 * The manager area is never gated so staff can toggle maintenance off.
 */
export const MaintenanceGate: React.FC<{ children: ReactNode }> = ({ children }) => {
  const location = useLocation();
  const userRole = useAppStore((state) => state.userRole);
  const maintenance = useAppStore((state) => state.maintenance);
  const setMaintenance = useAppStore((state) => state.setMaintenance);

  const [message, setMessage] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [dismissed, setDismissed] = useState(false);
  const lastNotice = useRef<string | undefined>(undefined);

  // Managers (and the whole /manager area, incl. login) are exempt.
  const exempt = userRole === 'manager' || location.pathname.startsWith('/manager');

  const poll = useCallback(async () => {
    try {
      const status = await statusService.getStatus();
      setMaintenance(status.maintenanceMode);
      setMessage(status.message);
      setNotice(status.maintenanceMode ? undefined : status.notice);
    } catch {
      // Fails open — a status hiccup never traps users behind the screen.
    }
  }, [setMaintenance]);

  useEffect(() => {
    poll();
    const timer = window.setInterval(poll, POLL_MS);
    return () => window.clearInterval(timer);
  }, [poll]);

  // A 503 can flip maintenance on between polls — fetch details right away.
  useEffect(() => {
    if (maintenance) {
      poll();
    }
  }, [maintenance, poll]);

  // Re-show the notice banner when its text changes.
  useEffect(() => {
    if (notice !== lastNotice.current) {
      lastNotice.current = notice;
      setDismissed(false);
    }
  }, [notice]);

  if (maintenance && !exempt) {
    return <MaintenanceScreen message={message} />;
  }

  return (
    <>
      {notice && !exempt && !dismissed && (
        <Alert
          banner
          type="info"
          showIcon
          closable
          message={notice}
          onClose={() => setDismissed(true)}
          style={{ justifyContent: 'center' }}
        />
      )}
      {children}
    </>
  );
};
