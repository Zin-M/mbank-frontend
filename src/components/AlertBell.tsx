import { Badge, Dropdown, Empty, List, Tag, Typography } from 'antd';
import { BellOutlined, WarningOutlined, LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { useMonitor } from '../hooks/MonitorContext';
import type { AccountEvent, LiveAlert } from '../hooks/useMonitorSocket';
import { formatCurrency } from './transactionHelpers';

const { Text } = Typography;

const statusDot: Record<string, string> = {
  connected: '#52c41a',
  connecting: '#faad14',
  disconnected: '#d9d9d9',
  error: '#ff4d4f',
};

type Notification =
  | { key: string; kind: 'alert'; at: number; data: LiveAlert }
  | { key: string; kind: 'account'; at: number; data: AccountEvent };

const severityColor = (severity?: string): string =>
  severity === 'critical' ? 'red' : severity === 'high' ? 'orange' : 'gold';

const renderNotification = (n: Notification) => {
  if (n.kind === 'alert') {
    const a = n.data;
    return (
      <List.Item style={{ padding: '10px 16px' }}>
        <List.Item.Meta
          avatar={<WarningOutlined style={{ color: '#fa8c16', fontSize: 18 }} />}
          title={(
            <span>
              {a.severity && <Tag color={severityColor(a.severity)}>{a.severity.toUpperCase()}</Tag>}
              <Text>{a.reason}</Text>
            </span>
          )}
          description={(
            <Text type="secondary" style={{ fontSize: 12 }}>
              {a.amount && <>{formatCurrency(a.amount)} · </>}
              {a.accountNumber && <>Acct {a.accountNumber} · </>}
              {a.customerName && <>{a.customerName} · </>}
              {new Date(a.receivedAt).toLocaleTimeString()}
            </Text>
          )}
        />
      </List.Item>
    );
  }

  const e = n.data;
  const frozen = e.kind === 'frozen';
  return (
    <List.Item style={{ padding: '10px 16px' }}>
      <List.Item.Meta
        avatar={frozen
          ? <LockOutlined style={{ color: '#cf1322', fontSize: 18 }} />
          : <UnlockOutlined style={{ color: '#3f8600', fontSize: 18 }} />}
        title={(
          <span>
            <Tag color={frozen ? 'red' : 'green'}>{frozen ? 'Account Frozen' : 'Account Reinstated'}</Tag>
            {e.accountNumber && <Text>Acct {e.accountNumber}</Text>}
          </span>
        )}
        description={(
          <Text type="secondary" style={{ fontSize: 12 }}>
            {e.customerName && <>{e.customerName} · </>}
            {e.reason && <>{e.reason} · </>}
            {new Date(e.receivedAt).toLocaleTimeString()}
          </Text>
        )}
      />
    </List.Item>
  );
};

// Header notification bell: live badge of monitoring alerts + account
// freeze/unfreeze events with a dropdown of the most recent ones. Fed by the
// shared monitor socket.
export const AlertBell: React.FC = () => {
  const { alerts, accountEvents, status } = useMonitor();

  const notifications: Notification[] = [
    ...alerts.map((a): Notification => ({ key: a.key, kind: 'alert', at: a.receivedAt, data: a })),
    ...accountEvents.map((e): Notification => ({ key: e.key, kind: 'account', at: e.receivedAt, data: e })),
  ].sort((a, b) => b.at - a.at);

  const dropdownRender = () => (
    <div
      style={{
        width: 340,
        maxHeight: 420,
        overflowY: 'auto',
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
      </div>
      {notifications.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No notifications" style={{ padding: 24 }} />
      ) : (
        <List size="small" dataSource={notifications} renderItem={renderNotification} rowKey="key" />
      )}
    </div>
  );

  return (
    <Dropdown trigger={['click']} placement="bottomRight" dropdownRender={dropdownRender}>
      <Badge count={notifications.length} overflowCount={99} size="small" offset={[-2, 4]}>
        <BellOutlined style={{ fontSize: 18, cursor: 'pointer', padding: 4 }} />
      </Badge>
    </Dropdown>
  );
};
