import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Empty,
  List,
  Row,
  Space,
  Spin,
  Statistic,
  Tag,
  Typography,
} from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { dashboardService } from '../../services/dashboardService';
import type { DashboardStats, SystemHealth } from '../../services/dashboardService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { useMonitor } from '../../hooks/MonitorContext';
import type { ConnectionStatus } from '../../hooks/useMonitorSocket';
import {
  formatCurrency,
  isCredit,
  TransactionStatusTag,
  TransactionTypeTag,
} from '../../components/transactionHelpers';

const { Title, Text } = Typography;

const prettifyKey = (key: string): string =>
  key
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const formatUptime = (seconds: number): string => {
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m ${s % 60}s`;
};

const statusBadge: Record<ConnectionStatus, { status: 'success' | 'processing' | 'error' | 'default'; text: string }> = {
  connected: { status: 'success', text: 'Live' },
  connecting: { status: 'processing', text: 'Connecting…' },
  disconnected: { status: 'default', text: 'Disconnected' },
  error: { status: 'error', text: 'Connection error' },
};

// Renders a free-form stats object: scalars become Statistic tiles, nested
// objects become a small labelled breakdown card. Robust to unknown shapes.
const StatsGrid: React.FC<{ stats: DashboardStats }> = ({ stats }) => {
  const entries = Object.entries(stats);
  if (entries.length === 0) {
    return <Empty description="No statistics available" />;
  }

  return (
    <Row gutter={[16, 16]}>
      {entries.map(([key, value]) => {
        if (isPlainObject(value)) {
          return (
            <Col xs={24} sm={12} lg={8} key={key}>
              <Card size="small" title={prettifyKey(key)}>
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  {Object.entries(value).map(([subKey, subValue]) =>
                    isPlainObject(subValue) ? (
                      <div key={subKey}>
                        <Text type="secondary">{prettifyKey(subKey)}</Text>
                        <div style={{ marginTop: 4, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {Object.entries(subValue).map(([k, v]) => (
                            <Tag key={k} style={{ margin: 0 }}>
                              {prettifyKey(k)}: <Text strong>{String(v)}</Text>
                            </Tag>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div key={subKey} style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Text type="secondary">{prettifyKey(subKey)}</Text>
                        <Text strong>{String(subValue)}</Text>
                      </div>
                    ),
                  )}
                </Space>
              </Card>
            </Col>
          );
        }

        return (
          <Col xs={12} sm={8} lg={6} key={key}>
            <Card size="small">
              <Statistic title={prettifyKey(key)} value={value as number | string} />
            </Card>
          </Col>
        );
      })}
    </Row>
  );
};

const HealthPanel: React.FC<{ health: SystemHealth }> = ({ health }) => {
  const entries = Object.entries(health);
  if (entries.length === 0) {
    return <Empty description="No health data" />;
  }

  return (
    <Row gutter={[16, 16]}>
      {entries.map(([key, value]) => {
        const lower = key.toLowerCase();
        let display: React.ReactNode = String(value);

        if (typeof value === 'boolean') {
          const on = value;
          const isMaintenance = lower.includes('maintenance');
          display = (
            <Tag color={isMaintenance ? (on ? 'red' : 'green') : on ? 'green' : 'default'}>
              {isMaintenance ? (on ? 'ON' : 'OFF') : on ? 'Yes' : 'No'}
            </Tag>
          );
        } else if (typeof value === 'number' && lower.includes('uptime')) {
          display = formatUptime(value);
        } else if (typeof value === 'string' && lower.includes('time')) {
          display = new Date(value).toLocaleString();
        }

        return (
          <Col xs={12} sm={8} key={key}>
            <Text type="secondary" style={{ display: 'block' }}>{prettifyKey(key)}</Text>
            <div style={{ fontSize: 18, fontWeight: 600 }}>{display}</div>
          </Col>
        );
      })}
    </Row>
  );
};

export const ManagerDashboard: React.FC = () => {
  const { status, events, accountEvents, reconnect } = useMonitor();
  const [stats, setStats] = useState<DashboardStats>({});
  const [health, setHealth] = useState<SystemHealth>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const [statsData, healthData] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getHealth(),
      ]);
      setStats(statsData);
      setHealth(healthData);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load dashboard snapshot.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSnapshot();
  }, [loadSnapshot]);

  // Refresh the HTTP snapshot whenever a live transaction or account event
  // lands so aggregate tiles (volume, frozen count) stay in sync with the feed.
  useEffect(() => {
    if (events.length > 0 || accountEvents.length > 0) {
      loadSnapshot();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.length, accountEvents.length]);

  const badge = statusBadge[status];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <Title level={2} style={{ margin: 0 }}>Real-Time Monitoring</Title>
        <Space>
          <Badge status={badge.status} text={badge.text} />
          {(status === 'disconnected' || status === 'error') && (
            <Button size="small" icon={<ReloadOutlined />} onClick={reconnect}>Reconnect</Button>
          )}
          <Button size="small" icon={<ReloadOutlined />} onClick={loadSnapshot}>Refresh</Button>
        </Space>
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ margin: '16px 0' }} />}

      <Spin spinning={loading}>
        <div style={{ marginTop: 24 }}>
          <StatsGrid stats={stats} />
        </div>

        <Card title="System Health" style={{ marginTop: 24 }}>
          <HealthPanel health={health} />
        </Card>
      </Spin>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24}>
          <Card
            title="Live Transaction Feed"
            extra={<Badge count={events.length} overflowCount={99} showZero color="#667eea" />}
            styles={{ body: { maxHeight: 420, overflowY: 'auto' } }}
          >
            {events.length === 0 ? (
              <Empty description="Waiting for live transactions…" />
            ) : (
              <List
                dataSource={events}
                renderItem={(evt) => (
                  <List.Item
                    extra={(
                      <Text strong style={{ color: isCredit(evt.tx.type) ? '#3f8600' : '#cf1322' }}>
                        {isCredit(evt.tx.type) ? '+' : '-'}
                        {formatCurrency(evt.tx.amount)}
                      </Text>
                    )}
                  >
                    <List.Item.Meta
                      title={(
                        <Space size={4} wrap>
                          <TransactionTypeTag type={evt.tx.type} />
                          {evt.kind === 'rolledback' && <Tag color="volcano">Rolled Back</Tag>}
                          <TransactionStatusTag status={evt.tx.status} />
                        </Space>
                      )}
                      description={(
                        <Space size={8} wrap>
                          {evt.tx.accountNumber && <Text type="secondary">Acct {evt.tx.accountNumber}</Text>}
                          {evt.tx.customerName && <Text type="secondary">· {evt.tx.customerName}</Text>}
                          <Text type="secondary">· {new Date(evt.receivedAt).toLocaleTimeString()}</Text>
                        </Space>
                      )}
                    />
                  </List.Item>
                )}
              />
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};
