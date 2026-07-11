import { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Button, Dropdown, Empty, List, Spin, Typography, message } from 'antd';
import {
  BellOutlined,
  WarningOutlined,
  LockOutlined,
  UnlockOutlined,
  TransactionOutlined,
  RollbackOutlined,
  UserAddOutlined,
  CustomerServiceOutlined,
} from '@ant-design/icons';
import { Link } from '@tanstack/react-router';
import type { AppNotification, NotificationService } from '../services/notificationService';
import { getErrorMessage } from '../services/apiResponseUtils';
import type { ConnectionStatus } from '../hooks/useMonitorSocket';

const { Text } = Typography;

const statusDot: Record<string, string> = {
  connected: '#52c41a',
  connecting: '#faad14',
  disconnected: '#d9d9d9',
  error: '#ff4d4f',
};

const eventIcon = (eventType: string): React.ReactNode => {
  if (eventType.startsWith('alert:')) {
    return <WarningOutlined style={{ color: '#fa8c16', fontSize: 18 }} />;
  }
  if (eventType === 'account:frozen') {
    return <LockOutlined style={{ color: '#cf1322', fontSize: 18 }} />;
  }
  if (eventType === 'account:unfrozen') {
    return <UnlockOutlined style={{ color: '#3f8600', fontSize: 18 }} />;
  }
  if (eventType === 'transaction:rolledback') {
    return <RollbackOutlined style={{ color: '#cf1322', fontSize: 18 }} />;
  }
  if (eventType.startsWith('transaction:')) {
    return <TransactionOutlined style={{ color: '#667eea', fontSize: 18 }} />;
  }
  if (eventType === 'customer:registered') {
    return <UserAddOutlined style={{ color: '#1677ff', fontSize: 18 }} />;
  }
  if (eventType.startsWith('support:')) {
    return <CustomerServiceOutlined style={{ color: '#722ed1', fontSize: 18 }} />;
  }
  return <BellOutlined style={{ color: '#8c8c8c', fontSize: 18 }} />;
};

interface NotificationBellProps {
  service: NotificationService;
  // Increments on any live socket event → triggers a refetch.
  signal: number;
  status?: ConnectionStatus;
  // Optional "view all" footer link.
  footerLink?: { to: string; label: string };
  // Colour of the trigger bell icon (e.g. white on a dark header).
  iconColor?: string;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({
  service,
  signal,
  status,
  footerLink,
  iconColor,
}) => {
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchCount = useCallback(async () => {
    try {
      setUnread(await service.getUnreadCount());
    } catch {
      /* badge is best-effort; ignore transient failures */
    }
  }, [service]);

  const fetchList = useCallback(async () => {
    setLoading(true);
    try {
      const result = await service.listNotifications({ limit: 20 });
      setItems(result.data);
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [service]);

  // Initial badge load.
  useEffect(() => {
    fetchCount();
  }, [fetchCount]);

  // Live events: refresh the badge, and the list too while the dropdown is open.
  const firstSignal = useRef(true);
  useEffect(() => {
    if (firstSignal.current) {
      firstSignal.current = false;
      return;
    }
    fetchCount();
    if (open) {
      fetchList();
    }
  }, [signal, open, fetchCount, fetchList]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      fetchList();
      fetchCount();
    }
  };

  const handleItemClick = async (item: AppNotification) => {
    if (item.isRead) {
      return;
    }
    // Optimistic: flip locally, then persist.
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    setUnread((n) => Math.max(0, n - 1));
    try {
      await service.markRead(item.id);
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to mark as read.'));
      fetchCount();
      fetchList();
    }
  };

  const handleMarkAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnread(0);
    try {
      await service.markAllRead();
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to mark all as read.'));
      fetchCount();
      fetchList();
    }
  };

  const renderItem = (item: AppNotification) => (
    <List.Item
      style={{
        padding: '10px 16px',
        cursor: item.isRead ? 'default' : 'pointer',
        background: item.isRead ? undefined : 'rgba(102,126,234,0.06)',
      }}
      onClick={() => handleItemClick(item)}
    >
      <List.Item.Meta
        avatar={eventIcon(item.eventType)}
        title={(
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {!item.isRead && (
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#667eea',
                  flexShrink: 0,
                }}
              />
            )}
            <Text strong={!item.isRead} style={{ fontSize: 14 }}>
              {item.title}
            </Text>
          </span>
        )}
        description={(
          <Text type="secondary" style={{ fontSize: 12 }}>
            {item.body && <>{item.body}<br /></>}
            {item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}
          </Text>
        )}
      />
    </List.Item>
  );

  const dropdownRender = () => (
    <div
      style={{
        width: 360,
        maxHeight: 460,
        display: 'flex',
        flexDirection: 'column',
        background: '#fff',
        borderRadius: 8,
        boxShadow: '0 6px 16px rgba(0,0,0,0.12)',
      }}
    >
      <div
        style={{
          padding: '10px 16px',
          borderBottom: '1px solid #f0f0f0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <Text strong>Notifications</Text>
        <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Button type="link" size="small" style={{ padding: 0 }} onClick={handleMarkAll} disabled={unread === 0}>
            Mark all read
          </Button>
          {status && (
            <Text style={{ fontSize: 12 }} type="secondary">
              <span
                style={{
                  display: 'inline-block',
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: statusDot[status] ?? '#d9d9d9',
                  marginRight: 6,
                }}
              />
              {status === 'connected' ? 'Live' : status}
            </Text>
          )}
        </span>
      </div>

      <div style={{ overflowY: 'auto', flex: 1 }}>
        {loading && items.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center' }}>
            <Spin />
          </div>
        ) : items.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No notifications" style={{ padding: 24 }} />
        ) : (
          <List size="small" dataSource={items} renderItem={renderItem} rowKey="id" />
        )}
      </div>

      {footerLink && (
        <div style={{ padding: '8px 16px', borderTop: '1px solid #f0f0f0', textAlign: 'center' }}>
          <Link to={footerLink.to} style={{ fontSize: 13 }} onClick={() => setOpen(false)}>
            {footerLink.label}
          </Link>
        </div>
      )}
    </div>
  );

  return (
    <Dropdown
      trigger={['click']}
      placement="bottomRight"
      open={open}
      onOpenChange={handleOpenChange}
      dropdownRender={dropdownRender}
    >
      <Badge count={unread} overflowCount={99} size="small" offset={[-2, 4]}>
        <BellOutlined style={{ fontSize: 18, cursor: 'pointer', padding: 4, color: iconColor }} />
      </Badge>
    </Dropdown>
  );
};
