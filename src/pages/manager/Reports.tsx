import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Input,
  Select,
  Space,
  Spin,
  Tabs,
  Typography,
  message,
} from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import { reportService } from '../../services/reportService';
import type { AuditExportParams } from '../../services/reportService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { ReportTable } from '../../components/ReportTable';
import { useAppStore } from '../../store/useAppStore';

const { Paragraph } = Typography;
const { RangePicker } = DatePicker;

const superAdminRoles = new Set(['Admin', 'Super_Admin', 'SuperAdmin', 'SUPER_ADMIN']);

type DateRange = [Dayjs | null, Dayjs | null] | null;

const rangeToParams = (range: DateRange) => ({
  from: range?.[0] ? range[0].startOf('day').toISOString() : undefined,
  to: range?.[1] ? range[1].endOf('day').toISOString() : undefined,
});

// Loads report JSON on mount and whenever `key` changes (i.e. filters change),
// so the data shows without an extra click. `run` is read through a ref to keep
// the effect keyed purely on the serialized params.
const useReport = (run: () => Promise<unknown>, key: string) => {
  const [data, setData] = useState<unknown>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  // Keep the latest fetcher without making it an effect dependency, so the
  // reload is keyed purely on the serialized params.
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  });

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(undefined);

      try {
        const result = await runRef.current();
        if (active) {
          setData(result);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Unable to load this report.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [key]);

  return { data, loading, error };
};

interface ReportRunnerProps {
  description: string;
  filters?: React.ReactNode;
  data: unknown;
  loading: boolean;
  error?: string;
  download: () => Promise<void>;
}

const ReportRunner: React.FC<ReportRunnerProps> = ({
  description,
  filters,
  data,
  loading,
  error,
  download,
}) => {
  const [downloading, setDownloading] = useState(false);

  const runDownload = async () => {
    setDownloading(true);
    try {
      await download();
      message.success('CSV downloaded');
    } catch (err) {
      message.error(getErrorMessage(err, 'CSV export failed, please try again.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Card variant="borderless" styles={{ body: { paddingTop: 8 } }}>
      <Paragraph type="secondary">{description}</Paragraph>
      <Space wrap style={{ marginBottom: 16 }}>
        {filters}
        <Button type="primary" icon={<DownloadOutlined />} onClick={runDownload} loading={downloading}>
          Download CSV
        </Button>
      </Space>
      {error ? (
        <Alert type="error" message={error} showIcon />
      ) : (
        <Spin spinning={loading}>
          <ReportTable data={data} />
        </Spin>
      )}
    </Card>
  );
};

const KycPendingTab: React.FC<{ isAdmin: boolean }> = ({ isAdmin }) => {
  const [branchId, setBranchId] = useState('');
  const [applied, setApplied] = useState('');
  const params = { branchId: applied.trim() || undefined };
  const { data, loading, error } = useReport(() => reportService.kycPending.fetch(params), JSON.stringify(params));

  return (
    <ReportRunner
      description="Customers currently awaiting KYC approval, with a per-branch pending count to support onboarding and staffing."
      filters={
        isAdmin ? (
          <Input
            allowClear
            placeholder="Branch ID — press Enter to filter"
            style={{ width: 280 }}
            value={branchId}
            onChange={(event) => {
              setBranchId(event.target.value);
              if (event.target.value === '') {
                setApplied('');
              }
            }}
            onPressEnter={() => setApplied(branchId)}
          />
        ) : undefined
      }
      data={data}
      loading={loading}
      error={error}
      download={() => reportService.kycPending.downloadCsv(params)}
    />
  );
};

const AlertsTab: React.FC = () => {
  const [range, setRange] = useState<DateRange>(null);
  const params = rangeToParams(range);
  const { data, loading, error } = useReport(() => reportService.alerts.fetch(params), JSON.stringify(params));

  return (
    <ReportRunner
      description="Triggered security alerts over the period — blocked high-value transactions, suspicious activity and frozen-account actions — broken down by severity and resolution status."
      filters={<RangePicker value={range} onChange={setRange} />}
      data={data}
      loading={loading}
      error={error}
      download={() => reportService.alerts.downloadCsv(params)}
    />
  );
};

const TierUpgradesTab: React.FC = () => {
  const [range, setRange] = useState<DateRange>(null);
  const params = rangeToParams(range);
  const { data, loading, error } = useReport(() => reportService.tierUpgrades.fetch(params), JSON.stringify(params));

  return (
    <ReportRunner
      description="Customers automatically promoted by the nightly tier-evaluation batch, including from/to tier and the qualifying deposit volume, transaction count and account age."
      filters={<RangePicker value={range} onChange={setRange} />}
      data={data}
      loading={loading}
      error={error}
      download={() => reportService.tierUpgrades.downloadCsv(params)}
    />
  );
};

const AuditExportTab: React.FC = () => {
  const [range, setRange] = useState<DateRange>(null);
  const [actionType, setActionType] = useState<string>();
  const [actorType, setActorType] = useState<AuditExportParams['actorType']>();

  const params: AuditExportParams = {
    ...rangeToParams(range),
    actionType: actionType || undefined,
    actorType,
  };
  const { data, loading, error } = useReport(() => reportService.auditExport.fetch(params), JSON.stringify(params));

  return (
    <ReportRunner
      description="Immutable audit trail — tier overrides, transaction rollbacks, KYC approvals/rejections and freezes — with the responsible manager, for external financial audits. Capped at the 10,000 most-recent rows."
      filters={
        <>
          <RangePicker value={range} onChange={setRange} />
          <Select
            allowClear
            placeholder="Action type"
            style={{ width: 220 }}
            value={actionType}
            onChange={setActionType}
            options={[
              { label: 'Customer Tier Changed', value: 'CUSTOMER_TIER_CHANGED' },
              { label: 'Customer Status Changed', value: 'CUSTOMER_STATUS_CHANGED' },
              { label: 'Customer Approved', value: 'CUSTOMER_APPROVED' },
              { label: 'Customer Rejected', value: 'CUSTOMER_REJECTED' },
              { label: 'Transaction Rolled Back', value: 'TRANSACTION_ROLLED_BACK' },
              { label: 'Account Frozen', value: 'ACCOUNT_FROZEN' },
            ]}
          />
          <Select
            allowClear
            placeholder="Actor type"
            style={{ width: 160 }}
            value={actorType}
            onChange={setActorType}
            options={[
              { label: 'Manager', value: 'Manager' },
              { label: 'Customer', value: 'Customer' },
              { label: 'System', value: 'System' },
            ]}
          />
        </>
      }
      data={data}
      loading={loading}
      error={error}
      download={() => reportService.auditExport.downloadCsv(params)}
    />
  );
};

export const Reports: React.FC = () => {
  const managerInfo = useAppStore((state) => state.managerInfo);
  const isAdmin = Boolean(managerInfo?.role && superAdminRoles.has(managerInfo.role));

  return (
    <Card title="Reports & Exports" styles={{ body: { paddingTop: 0 } }}>
      <Tabs
        defaultActiveKey="kyc-pending"
        items={[
          { key: 'kyc-pending', label: 'KYC Pending', children: <KycPendingTab isAdmin={isAdmin} /> },
          { key: 'alerts', label: 'Security Alerts', children: <AlertsTab /> },
          { key: 'tier-upgrades', label: 'Tier Upgrades', children: <TierUpgradesTab /> },
          { key: 'audit', label: 'Audit Export', children: <AuditExportTab /> },
        ]}
      />
    </Card>
  );
};
