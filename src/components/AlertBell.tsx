import { useMonitor } from '../hooks/MonitorContext';
import { managerNotificationService } from '../services/notificationService';
import { NotificationBell } from './NotificationBell';

// Manager header notification bell. Backed by the persistent notification inbox
// and bumped live by the shared MonitorProvider socket (eventSignal).
export const AlertBell: React.FC = () => {
  const { status, eventSignal } = useMonitor();

  return (
    <NotificationBell
      service={managerNotificationService}
      signal={eventSignal}
      status={status}
      footerLink={{ to: '/manager/alerts', label: 'View all security alerts' }}
    />
  );
};
