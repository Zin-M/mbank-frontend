import React, { useEffect, useRef, useState } from 'react';
import { Button, message, Tag, Typography } from 'antd';
import { SafetyOutlined, CheckOutlined } from '@ant-design/icons';
import {
  ProTable,
  ModalForm,
  ProFormSelect,
  ProFormTextArea,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { alertService } from '../../services/alertService';
import type {
  SecurityAlert,
  AlertType,
  AlertResolutionStatus,
  ResolveAlertInput,
} from '../../services/alertService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { formatCurrency } from '../../components/transactionHelpers';
import { useMonitor } from '../../hooks/MonitorContext';

const { Text } = Typography;

const severityColor = (severity?: string): string =>
  severity === 'critical' ? 'red' : severity === 'high' ? 'orange' : 'gold';

const alertTypeLabels: Record<string, string> = {
  High_Value_Transaction: 'High-Value Transaction',
  Suspicious_Activity: 'Suspicious Activity',
};

const resolutionColor: Record<AlertResolutionStatus, string> = {
  Open: 'gold',
  Resolved: 'green',
  Dismissed: 'default',
};

export const SecurityAlerts: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const [resolveTarget, setResolveTarget] = useState<SecurityAlert>();

  // Live refresh: the shared monitor socket pushes alert:new / alert:resolved.
  // Reload the table whenever either feed grows so the list stays current.
  const { alerts, resolvedAlerts } = useMonitor();
  const liveSignal = alerts.length + resolvedAlerts.length;
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    actionRef.current?.reload();
  }, [liveSignal]);

  const handleResolve = async (fields: ResolveAlertInput) => {
    if (!resolveTarget?.id) return false;
    const hide = message.loading('Updating alert…', 0);
    try {
      await alertService.resolveAlert(resolveTarget.id, {
        status: fields.status,
        note: fields.note?.trim() || undefined,
      });
      hide();
      message.success(
        fields.status === 'Resolved' ? 'Alert resolved.' : 'Alert dismissed.',
      );
      setResolveTarget(undefined);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Unable to update the alert, please try again.'));
      return false;
    }
  };

  const columns: ProColumns<SecurityAlert>[] = [
    {
      title: 'Date',
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      search: false,
    },
    {
      title: 'Severity',
      dataIndex: 'severity',
      search: false,
      render: (_, record) =>
        record.severity ? (
          <Tag color={severityColor(record.severity)}>{record.severity.toUpperCase()}</Tag>
        ) : (
          '—'
        ),
    },
    {
      title: 'Type',
      dataIndex: 'alertType',
      valueType: 'select',
      valueEnum: {
        High_Value_Transaction: { text: 'High-Value Transaction' },
        Suspicious_Activity: { text: 'Suspicious Activity' },
      },
      render: (_, record) => alertTypeLabels[record.alertType] ?? record.alertType,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      search: false,
      align: 'right',
      render: (_, record) =>
        record.amount !== undefined ? (
          <Text strong>{formatCurrency(record.amount)}</Text>
        ) : (
          '—'
        ),
    },
    {
      title: 'Account',
      dataIndex: 'accountNumber',
      copyable: true,
      search: false,
      render: (_, record) => record.accountNumber || '—',
    },
    {
      title: 'Customer',
      dataIndex: 'customerName',
      search: false,
      render: (_, record) => record.customerName || '—',
    },
    {
      title: 'Reason',
      dataIndex: 'reason',
      search: false,
      ellipsis: true,
      render: (_, record) => record.reason || '—',
    },
    {
      title: 'Status',
      dataIndex: 'resolutionStatus',
      valueType: 'select',
      valueEnum: {
        Open: { text: 'Open' },
        Resolved: { text: 'Resolved' },
        Dismissed: { text: 'Dismissed' },
      },
      render: (_, record) => (
        <Tag color={resolutionColor[record.resolutionStatus] ?? 'default'}>
          {record.resolutionStatus}
        </Tag>
      ),
    },
    {
      title: 'Actions',
      dataIndex: 'option',
      valueType: 'option',
      render: (_, record) => {
        if (record.resolutionStatus !== 'Open') {
          return <Tag color="default">No action</Tag>;
        }
        return (
          <Button
            type="link"
            icon={<CheckOutlined />}
            onClick={() => setResolveTarget(record)}
          >
            Review
          </Button>
        );
      },
    },
  ];

  return (
    <div>
      <ProTable<SecurityAlert>
        headerTitle="Security Alerts"
        actionRef={actionRef}
        rowKey="id"
        scroll={{ x: 'max-content' }}
        search={{
          labelWidth: 120,
          searchText: 'Search',
          resetText: 'Reset',
        }}
        request={async (params) => {
          try {
            const result = await alertService.listAlerts({
              page: params.current,
              limit: params.pageSize,
              resolutionStatus: (params.resolutionStatus as AlertResolutionStatus) || undefined,
              alertType: (params.alertType as AlertType) || undefined,
            });

            return {
              data: result.data,
              success: true,
              total: result.total,
            };
          } catch (error) {
            message.error(getErrorMessage(error, 'Unable to load security alerts.'));
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
      />

      <ModalForm<ResolveAlertInput>
        title="Review Security Alert"
        open={resolveTarget !== undefined}
        onOpenChange={(open) => {
          if (!open) setResolveTarget(undefined);
        }}
        onFinish={handleResolve}
        initialValues={{ status: 'Resolved' }}
        modalProps={{
          destroyOnClose: true,
          maskClosable: false,
          okText: 'Submit',
          cancelText: 'Cancel',
        }}
        submitter={{
          searchConfig: { submitText: 'Submit', resetText: 'Cancel' },
        }}
      >
        <div style={{ marginBottom: 16 }}>
          <Text type="secondary">
            <SafetyOutlined style={{ marginRight: 6 }} />
            {resolveTarget?.reason || 'Security alert'}
            {resolveTarget?.amount !== undefined && <> · {formatCurrency(resolveTarget.amount)}</>}
            {resolveTarget?.customerName && <> · {resolveTarget.customerName}</>}
          </Text>
        </div>
        <ProFormSelect
          name="status"
          label="Resolution"
          rules={[{ required: true, message: 'Please choose a resolution.' }]}
          valueEnum={{
            Resolved: 'Resolve (legitimate / handled)',
            Dismissed: 'Dismiss (false positive)',
          }}
        />
        <ProFormTextArea
          name="note"
          label="Note"
          placeholder="Optional note (max 500 characters)"
          fieldProps={{ maxLength: 500, showCount: true, rows: 3 }}
        />
      </ModalForm>
    </div>
  );
};
