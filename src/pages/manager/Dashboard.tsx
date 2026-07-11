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
import {
  ReloadOutlined,
  TeamOutlined,
  WalletOutlined,
  TransactionOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { lazy, Suspense } from 'react';
import { dashboardService } from '../../services/dashboardService';
import type { DashboardStats, SystemHealth } from '../../services/dashboardService';

// Lazy: @ant-design/plots (G2) is ~1.5MB minified — keep it out of the main chunk.
const DashboardCharts = lazy(() =>
  import('../../components/DashboardCharts').then((m) => ({ default: m.DashboardCharts })),
);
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

// Non-metric keys that shouldn't render as their own card.
const HIDDEN_STAT_KEYS = new Set(['scope']);

const isMoneyKey = (key: string): boolean => /volume|amount|balance/i.test(key);

const accentFor = (key: string): string => {
  const k = key.toLowerCase();
  if (k.includes('customer')) return '#667eea';
  if (k.includes('account')) return '#13c2c2';
  if (k.includes('transaction')) return '#722ed1';
  return '#667eea';
};

const iconFor = (key: string): React.ReactNode => {
  const k = key.toLowerCase();
  if (k.includes('customer')) return <TeamOutlined />;
  if (k.includes('account')) return <WalletOutlined />;
  if (k.includes('transaction')) return <TransactionOutlined />;
  return <BarChartOutlined />;
};

const formatStatValue = (key: string, value: unknown): string =>
  isMoneyKey(key) && (typeof value === 'number' || typeof value === 'string')
    ? formatCurrency(value)
    : String(value);

// A single stat card: icon + title, a hero "total", then a labelled breakdown
// of the remaining scalars and any non-empty nested groups (e.g. By Status).
const StatCard: React.FC<{ statKey: string; value: Record<string, unknown> }> = ({ statKey, value }) => {
  const accent = accentFor(statKey);
  const entries = Object.entries(value);
  const total = entries.find(([k]) => k.toLowerCase() === 'total')?.[1];
  const scalarRows = entries.filter(([k, v]) => k.toLowerCase() !== 'total' && !isPlainObject(v));
  const nestedGroups = entries.filter(
    ([, v]) => isPlainObject(v) && Object.keys(v).length > 0,
  ) as [string, Record<string, unknown>][];
  const hasBreakdown = scalarRows.length > 0 || nestedGroups.length > 0;

  return (
    <Card styles={{ body: { padding: 20 } }} style={{ height: '100%', borderRadius: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 10,
            background: `${accent}1a`,
            color: accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 20,
            flexShrink: 0,
          }}
        >
          {iconFor(statKey)}
        </div>
        <Text strong style={{ fontSize: 15 }}>{prettifyKey(statKey)}</Text>
      </div>

      {total !== undefined && (
        <div style={{ marginBottom: hasBreakdown ? 16 : 0 }}>
          <div style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.1 }}>
            {formatStatValue('total', total)}
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>Total</Text>
        </div>
      )}

      <Space direction="vertical" size={10} style={{ width: '100%' }}>
        {scalarRows.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text type="secondary">{prettifyKey(k)}</Text>
            <Text strong>{formatStatValue(k, v)}</Text>
          </div>
        ))}
        {nestedGroups.map(([k, v]) => (
          <div key={k}>
            <Text type="secondary" style={{ fontSize: 12 }}>{prettifyKey(k)}</Text>
            <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {Object.entries(v).map(([sk, sv]) => (
                <Tag key={sk} style={{ margin: 0 }}>
                  {prettifyKey(sk)}: <Text strong>{String(sv)}</Text>
                </Tag>
              ))}
            </div>
          </div>
        ))}
      </Space>
    </Card>
  );
};

// Renders a free-form stats object, skipping non-metric keys. Nested objects
// become rich stat cards; any leftover scalars fall back to compact tiles.
const StatsGrid: React.FC<{ stats: DashboardStats }> = ({ stats }) => {
  const entries = Object.entries(stats).filter(([key]) => !HIDDEN_STAT_KEYS.has(key.toLowerCase()));
  const cards = entries.filter(([, v]) => isPlainObject(v));
  const scalars = entries.filter(([, v]) => !isPlainObject(v));

  if (cards.length === 0 && scalars.length === 0) {
    return <Empty description="No statistics available" />;
  }

  return (
    <Row gutter={[16, 16]} align="stretch">
      {scalars.map(([key, value]) => (
        <Col xs={12} sm={8} lg={6} key={key}>
          <Card size="small" style={{ height: '100%', borderRadius: 12 }}>
            <Statistic title={prettifyKey(key)} value={value as number | string} />
          </Card>
        </Col>
      ))}
      {cards.map(([key, value]) => (
        <Col xs={24} sm={12} lg={8} key={key}>
          <StatCard statKey={key} value={value as Record<string, unknown>} />
        </Col>
      ))}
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
      </Spin>

      <Suspense fallback={<Spin style={{ display: 'block', marginTop: 24 }} />}>
        <DashboardCharts />
      </Suspense>

      <Spin spinning={loading}>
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
