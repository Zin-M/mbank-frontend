import React, { useRef } from 'react';
import { message, Tag, Tooltip, Typography } from 'antd';
import { ProTable } from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { auditLogService } from '../../services/auditLogService';
import type { AuditLog } from '../../services/auditLogService';
import { getErrorMessage } from '../../services/apiResponseUtils';

const { Text } = Typography;

// Turns CUSTOMER_TIER_CHANGED into "Customer Tier Changed".
const prettifyAction = (action: string): string =>
  action
    .toLowerCase()
    .split(/[_\s]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const actionColor = (action: string): string => {
  const value = action.toUpperCase();
  if (value.includes('TIER')) return 'purple';
  if (value.includes('ROLL')) return 'volcano';
  if (value.includes('DELETE')) return 'red';
  if (value.includes('REJECT')) return 'red';
  if (value.includes('APPROVE')) return 'green';
  if (value.includes('STATUS')) return 'gold';
  return 'blue';
};

const actorColor: Record<string, string> = {
  System: 'geekblue',
  Manager: 'purple',
  Customer: 'default',
};

export const AuditLogs: React.FC = () => {
  const actionRef = useRef<ActionType>(null);

  const columns: ProColumns<AuditLog>[] = [
    {
      title: 'Timestamp',
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      search: false,
      width: 180,
    },
    {
      title: 'Action',
      dataIndex: 'actionType',
      valueType: 'select',
      valueEnum: {
        CUSTOMER_TIER_CHANGED: { text: 'Customer Tier Changed' },
        CUSTOMER_STATUS_CHANGED: { text: 'Customer Status Changed' },
        CUSTOMER_APPROVED: { text: 'Customer Approved' },
        CUSTOMER_REJECTED: { text: 'Customer Rejected' },
        CUSTOMER_DELETED: { text: 'Customer Deleted' },
        TRANSACTION_ROLLED_BACK: { text: 'Transaction Rolled Back' },
      },
      fieldProps: { allowClear: true, showSearch: true },
      render: (_, record) => (
        <Tag color={actionColor(record.actionType)}>{prettifyAction(record.actionType)}</Tag>
      ),
    },
    {
      title: 'Actor',
      dataIndex: 'actorType',
      valueType: 'select',
      valueEnum: {
        Manager: { text: 'Manager' },
        Customer: { text: 'Customer' },
        System: { text: 'System (Automated)' },
      },
      render: (_, record) => (
        <span>
          <Tag color={actorColor[record.actorType] ?? 'default'}>{record.actorType}</Tag>
          {record.actorName && <Text type="secondary">{record.actorName}</Text>}
        </span>
      ),
    },
    {
      title: 'Target',
      dataIndex: 'targetId',
      copyable: true,
      render: (_, record) => (
        <span>
          {record.targetType && <Tag>{record.targetType}</Tag>}
          {record.targetId ? (
            <Tooltip title={record.targetId}>
              <Text code>{record.targetId.slice(0, 8)}…</Text>
            </Tooltip>
          ) : (
            '—'
          )}
        </span>
      ),
    },
    {
      title: 'Change',
      dataIndex: 'change',
      search: false,
      render: (_, record) => {
        if (record.oldValue || record.newValue) {
          return (
            <span>
              <Text delete type="secondary">{record.oldValue ?? '—'}</Text>
              {' → '}
              <Text strong>{record.newValue ?? '—'}</Text>
            </span>
          );
        }
        return record.details ? <Text type="secondary">{record.details}</Text> : '—';
      },
    },
    {
      title: 'Customer',
      dataIndex: 'customerId',
      hideInTable: true,
    },
    {
      title: 'Date range',
      dataIndex: 'dateRange',
      valueType: 'dateRange',
      hideInTable: true,
    },
  ];

  return (
    <div>
      <ProTable<AuditLog>
        headerTitle="Audit Log (Immutable)"
        actionRef={actionRef}
        rowKey="id"
        scroll={{ x: 'max-content' }}
        options={{ reload: true, density: false, setting: false }}
        search={{
          labelWidth: 110,
          searchText: 'Search',
          resetText: 'Reset',
        }}
        request={async (params) => {
          try {
            const dateRange = params.dateRange as [string, string] | undefined;

            const result = await auditLogService.listAuditLogs({
              page: params.current,
              limit: params.pageSize,
              actionType: params.actionType || undefined,
              actorType: params.actorType || undefined,
              targetId: params.targetId ? String(params.targetId) : undefined,
              customerId: params.customerId ? String(params.customerId) : undefined,
              from: dateRange?.[0] ? `${dateRange[0]}T00:00:00.000Z` : undefined,
              to: dateRange?.[1] ? `${dateRange[1]}T23:59:59.999Z` : undefined,
            });

            return { data: result.data, success: true, total: result.total };
          } catch (error) {
            message.error(getErrorMessage(error, 'Unable to load audit logs.'));
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
      />
    </div>
  );
};
