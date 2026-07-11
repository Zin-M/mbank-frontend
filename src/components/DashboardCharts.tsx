import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, Col, Empty, Row, Segmented, Space, Spin, Statistic, Typography } from 'antd';
import { Area, Bar, Column, Line, Pie } from '@ant-design/plots';
import { chartService } from '../services/chartService';
import type {
  AlertsSummary,
  BranchComparisonRow,
  GrowthPoint,
  MixItem,
  TierSlice,
  VolumePoint,
} from '../services/chartService';
import { useMonitor } from '../hooks/MonitorContext';
import { useAppStore } from '../store/useAppStore';

const { Text } = Typography;

// ---- Palette --------------------------------------------------------------
// Validated with the dataviz palette validator against the white card surface
// (worst adjacent CVD ΔE 21.2, target ≥ 12). The green sits below 3:1 contrast,
// so every chart using it ships a legend + tooltips (relief rule).
const SERIES = {
  deposits: '#1baf7a',
  withdrawals: '#e34948',
  transfers: '#2a78d6',
  transferIn: '#2a78d6',
  transferOut: '#eb6834',
  registered: '#2a78d6',
  approved: '#1baf7a',
  cumulative: '#4a3aa7',
  branch: '#2a78d6',
};
// Status palette (fixed, never reused as series colors).
const SEVERITY = { high: '#fab219', critical: '#d03b3b' };
// Ordinal blue ramp (entry → premium), light-surface-safe steps only.
const ORDINAL_RAMP = ['#86b6ef', '#6da7ec', '#5598e7', '#3987e5', '#2a78d6', '#256abf', '#1c5cab', '#184f95'];

const rampFor = (n: number): string[] => {
  if (n <= 1) {
    return [ORDINAL_RAMP[4]];
  }
  return Array.from({ length: n }, (_, i) =>
    ORDINAL_RAMP[Math.round((i * (ORDINAL_RAMP.length - 1)) / (n - 1))]);
};

const compactMoney = (value: number): string =>
  Number.isFinite(value)
    ? `$${Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value)}`
    : '';

const fullMoney = (value: number): string =>
  Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);

const WINDOW_OPTIONS = [
  { label: '7 days', value: 7 },
  { label: '30 days', value: 30 },
  { label: '90 days', value: 90 },
];

const typeLabels: Record<string, string> = {
  Deposit: 'Deposit',
  Withdrawal: 'Withdrawal',
  Transfer_In: 'Transfer In',
  Transfer_Out: 'Transfer Out',
};

// Minimum interval between socket-triggered refetches (per backend guidance).
const LIVE_REFRESH_MS = 30_000;

export const DashboardCharts: React.FC = () => {
  const { managerInfo } = useAppStore();
  const { eventSignal } = useMonitor();
  const isAdmin = managerInfo?.role === 'Admin';

  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [volume, setVolume] = useState<VolumePoint[]>([]);
  const [mix, setMix] = useState<MixItem[]>([]);
  const [growth, setGrowth] = useState<GrowthPoint[]>([]);
  const [alerts, setAlerts] = useState<AlertsSummary>();
  const [tiers, setTiers] = useState<TierSlice[]>([]);
  const [branches, setBranches] = useState<BranchComparisonRow[]>([]);

  const lastFetchRef = useRef(0);
  const pendingTimerRef = useRef<number | undefined>(undefined);

  const loadCharts = useCallback(async () => {
    lastFetchRef.current = Date.now();
    setLoading(true);

    // Weekly buckets past 30 days keep the volume chart readable.
    const granularity = days > 30 ? 'week' : 'day';
    const window = { days };

    const [volumeR, mixR, growthR, alertsR, tiersR, branchesR] = await Promise.allSettled([
      chartService.getTransactionVolume({ ...window, granularity }),
      chartService.getTransactionMix(window),
      chartService.getCustomerGrowth(window),
      chartService.getAlertsSummary(window),
      chartService.getTierDistribution(),
      isAdmin ? chartService.getBranchComparison(window) : Promise.resolve([]),
    ]);

    // Keep the previous data on individual failures so a blip doesn't blank a card.
    if (volumeR.status === 'fulfilled') setVolume(volumeR.value);
    if (mixR.status === 'fulfilled') setMix(mixR.value);
    if (growthR.status === 'fulfilled') setGrowth(growthR.value);
    if (alertsR.status === 'fulfilled') setAlerts(alertsR.value);
    if (tiersR.status === 'fulfilled') setTiers(tiersR.value);
    if (branchesR.status === 'fulfilled') setBranches(branchesR.value);

    setLoading(false);
  }, [days, isAdmin]);

  useEffect(() => {
    loadCharts();
  }, [loadCharts]);

  // Live events: refetch, but never more often than LIVE_REFRESH_MS — charts
  // are point-in-time aggregates, so we debounce rather than patching buckets.
  useEffect(() => {
    if (eventSignal === 0) {
      return;
    }
    const elapsed = Date.now() - lastFetchRef.current;
    if (elapsed >= LIVE_REFRESH_MS) {
      loadCharts();
      return;
    }
    if (pendingTimerRef.current === undefined) {
      pendingTimerRef.current = window.setTimeout(() => {
        pendingTimerRef.current = undefined;
        loadCharts();
      }, LIVE_REFRESH_MS - elapsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventSignal]);

  useEffect(() => () => window.clearTimeout(pendingTimerRef.current), []);

  // ---- Data reshaping (long format for grouped/stacked marks) ----
  const volumeLong = useMemo(
    () =>
      volume.flatMap((p) => [
        { date: p.date, type: 'Deposits', value: p.deposits },
        { date: p.date, type: 'Withdrawals', value: p.withdrawals },
        { date: p.date, type: 'Transfers', value: p.transfers },
      ]),
    [volume],
  );

  const growthLong = useMemo(
    () =>
      growth.flatMap((p) => [
        { date: p.date, series: 'Registered', value: p.registered },
        { date: p.date, series: 'Approved (day cohort)', value: p.approved },
      ]),
    [growth],
  );

  const alertsLong = useMemo(
    () =>
      (alerts?.byStatus ?? []).flatMap((row) => [
        { status: row.status, severity: 'High', value: row.high },
        { status: row.status, severity: 'Critical', value: row.critical },
      ]),
    [alerts],
  );

  const mixData = useMemo(
    () => mix.map((item) => ({ ...item, label: typeLabels[item.type] ?? item.type })),
    [mix],
  );

  const tierColors = useMemo(() => rampFor(tiers.length), [tiers.length]);
  const totalCustomers = growth.length > 0 ? growth[growth.length - 1].cumulative : undefined;

  return (
    <div style={{ marginTop: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Text strong style={{ fontSize: 16 }}>Analytics</Text>
        <Segmented
          options={WINDOW_OPTIONS}
          value={days}
          onChange={(value) => setDays(Number(value))}
        />
      </div>

      <Spin spinning={loading}>
        <Row gutter={[16, 16]}>
          {/* Volume trend — stacked area */}
          <Col xs={24} lg={16}>
            <Card size="small" title="Transaction Volume">
              {volumeLong.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : (
                <Area
                  data={volumeLong}
                  xField="date"
                  yField="value"
                  colorField="type"
                  stack
                  height={280}
                  scale={{
                    color: {
                      domain: ['Deposits', 'Withdrawals', 'Transfers'],
                      range: [SERIES.deposits, SERIES.withdrawals, SERIES.transfers],
                    },
                  }}
                  style={{ fillOpacity: 0.85 }}
                  axis={{ y: { labelFormatter: compactMoney } }}
                  legend={{ color: { position: 'top' } }}
                  tooltip={{
                    items: [
                      { channel: 'y', valueFormatter: (v: number) => fullMoney(v) },
                    ],
                  }}
                />
              )}
            </Card>
          </Col>

          {/* Mix — donut */}
          <Col xs={24} lg={8}>
            <Card size="small" title="Transaction Mix">
              {mixData.every((m) => m.count === 0) ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : (
                <Pie
                  data={mixData}
                  angleField="count"
                  colorField="label"
                  innerRadius={0.6}
                  height={280}
                  scale={{
                    color: {
                      domain: ['Deposit', 'Withdrawal', 'Transfer In', 'Transfer Out'],
                      range: [SERIES.deposits, SERIES.withdrawals, SERIES.transferIn, SERIES.transferOut],
                    },
                  }}
                  label={{ text: 'count', position: 'outside' }}
                  legend={{ color: { position: 'bottom' } }}
                  tooltip={{
                    items: [
                      (d: MixItem & { label: string }) => ({
                        name: d.label,
                        value: `${d.count} · ${fullMoney(d.amount)}`,
                      }),
                    ],
                  }}
                />
              )}
            </Card>
          </Col>

          {/* Customer growth — columns + separate cumulative line (no dual axis) */}
          <Col xs={24} lg={12}>
            <Card
              size="small"
              title="Customer Growth"
              extra={totalCustomers !== undefined && (
                <Text type="secondary">Total customers: <Text strong>{totalCustomers}</Text></Text>
              )}
            >
              {growth.length === 0 ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
              ) : (
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  <Column
                    data={growthLong}
                    xField="date"
                    yField="value"
                    colorField="series"
                    group
                    height={180}
                    scale={{
                      color: {
                        domain: ['Registered', 'Approved (day cohort)'],
                        range: [SERIES.registered, SERIES.approved],
                      },
                    }}
                    legend={{ color: { position: 'top' } }}
                  />
                  <Text type="secondary" style={{ fontSize: 12 }}>Cumulative total</Text>
                  <Line
                    data={growth}
                    xField="date"
                    yField="cumulative"
                    height={90}
                    style={{ stroke: SERIES.cumulative, lineWidth: 2 }}
                    axis={{ x: false }}
                  />
                </Space>
              )}
            </Card>
          </Col>

          {/* Alerts summary — grouped bar + KPI */}
          <Col xs={24} lg={12}>
            <Card
              size="small"
              title="Security Alerts"
              extra={alerts?.avgResolutionMinutes != null && (
                <Statistic
                  value={alerts.avgResolutionMinutes}
                  suffix="min avg resolution"
                  valueStyle={{ fontSize: 14 }}
                />
              )}
            >
              {alertsLong.every((r) => r.value === 0) ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No alerts in this window" />
              ) : (
                <Column
                  data={alertsLong}
                  xField="status"
                  yField="value"
                  colorField="severity"
                  group
                  height={280}
                  scale={{
                    color: {
                      domain: ['High', 'Critical'],
                      range: [SEVERITY.high, SEVERITY.critical],
                    },
                  }}
                  legend={{ color: { position: 'top' } }}
                />
              )}
            </Card>
          </Col>

          {/* Tier distribution — donut, ordinal ramp */}
          <Col xs={24} lg={isAdmin ? 8 : 12}>
            <Card size="small" title="Tier Distribution">
              {tiers.every((t) => t.customers === 0) ? (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No customers assigned" />
              ) : (
                <Pie
                  data={tiers}
                  angleField="customers"
                  colorField="tierName"
                  innerRadius={0.6}
                  height={280}
                  scale={{
                    color: {
                      domain: tiers.map((t) => t.tierName),
                      range: tierColors,
                    },
                  }}
                  label={{ text: 'customers', position: 'outside' }}
                  legend={{ color: { position: 'bottom' } }}
                />
              )}
            </Card>
          </Col>

          {/* Branch comparison — horizontal bar, Admin only, single hue */}
          {isAdmin && (
            <Col xs={24} lg={16}>
              <Card size="small" title="Branch Comparison (volume)">
                {branches.length === 0 ? (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
                ) : (
                  <Bar
                    data={branches}
                    xField="branchName"
                    yField="volume"
                    height={280}
                    style={{ fill: SERIES.branch }}
                    axis={{ y: { labelFormatter: compactMoney } }}
                    tooltip={{
                      items: [
                        (d: BranchComparisonRow) => ({
                          name: d.branchName,
                          value: `${fullMoney(d.volume)} · ${d.transactions} txns · ${d.customers} customers`,
                        }),
                      ],
                    }}
                  />
                )}
              </Card>
            </Col>
          )}
        </Row>
      </Spin>
    </div>
  );
};
