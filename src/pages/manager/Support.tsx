import { useCallback, useRef, useState } from 'react';
import {
  Button,
  Drawer,
  Grid,
  Segmented,
  Select,
  Space,
  Typography,
  message,
  notification,
} from 'antd';
import { ProTable } from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { supportService } from '../../services/supportService';
import type {
  ManagerTicketListParams,
  SupportTicket,
  TicketCategory,
  TicketDetail,
  TicketStatus,
} from '../../services/supportService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { useAppStore } from '../../store/useAppStore';
import { useSupportSocket } from '../../hooks/useSupportSocket';
import { TicketThread } from '../../components/TicketThread';
import { TicketCategoryTag, TicketStatusTag, isTicketClosed } from '../../components/supportHelpers';

const { Text } = Typography;

const statusValueEnum = {
  Open: { text: 'Open', status: 'Processing' },
  In_Progress: { text: 'In Progress', status: 'Warning' },
  Resolved: { text: 'Resolved', status: 'Success' },
  Closed: { text: 'Closed', status: 'Default' },
};

const categoryValueEnum = {
  General: { text: 'General' },
  Transaction: { text: 'Transaction' },
  Account: { text: 'Account' },
  Card: { text: 'Card' },
  Complaint: { text: 'Complaint' },
  Other: { text: 'Other' },
};

const statusOptions: { label: string; value: TicketStatus }[] = [
  { label: 'Open', value: 'Open' },
  { label: 'In Progress', value: 'In_Progress' },
  { label: 'Resolved', value: 'Resolved' },
  { label: 'Closed', value: 'Closed' },
];

type AssignedFilter = 'all' | 'mine';

export const Support: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const managerId = useAppStore((state) => state.managerInfo?.id);
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [assignedFilter, setAssignedFilter] = useState<AssignedFilter>('all');
  // Mirror the filter for the ProTable request closure.
  const assignedFilterRef = useRef<AssignedFilter>('all');
  assignedFilterRef.current = assignedFilter;

  const [detail, setDetail] = useState<TicketDetail | undefined>();
  const [detailLoading, setDetailLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [statusSaving, setStatusSaving] = useState(false);
  const [assigning, setAssigning] = useState(false);
  const openTicketIdRef = useRef<string | undefined>(undefined);
  openTicketIdRef.current = detail?.id;

  const reload = useCallback(() => actionRef.current?.reload(), []);

  // Silently re-pull the open thread; realtime events only carry a preview of
  // the message, so the full text must come from the API.
  const refreshOpenTicket = useCallback(async (ticketId: string) => {
    try {
      const result = await supportService.getTicket(ticketId);
      setDetail((prev) => (prev?.id === ticketId && result ? result : prev));
    } catch {
      /* the thread will catch up on the next open */
    }
  }, []);

  const openTicket = useCallback(async (ticketId: string) => {
    setDetail(undefined);
    setDetailLoading(true);
    try {
      const result = await supportService.getTicket(ticketId);
      setDetail(result);
    } catch (err) {
      message.error(getErrorMessage(err, 'Unable to load the ticket.'));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Live updates for branch staff: new tickets and customer replies.
  useSupportSocket({
    onTicketNew: (event) => {
      notification.info({
        message: 'New support ticket',
        description: event.subject
          ? `${event.customerName ? `${event.customerName}: ` : ''}${event.subject}`
          : 'A customer opened a new ticket.',
        placement: 'bottomRight',
      });
      reload();
    },
    onMessageNew: (event) => {
      if (event.ticketId && event.ticketId === openTicketIdRef.current) {
        refreshOpenTicket(event.ticketId);
      } else {
        notification.info({
          message: 'New reply on a ticket',
          description: event.body,
          placement: 'bottomRight',
        });
      }
      reload();
    },
  });

  const handleReply = async (text: string) => {
    if (!detail) {
      return;
    }
    setSending(true);
    try {
      await supportService.replyAsStaff(detail.id, text);
      // Refetch: the first staff reply also assigns the ticket and moves it
      // to In_Progress server-side.
      await refreshOpenTicket(detail.id);
      reload();
    } catch (err) {
      message.error(getErrorMessage(err, 'Could not send your reply.'));
    } finally {
      setSending(false);
    }
  };

  const handleStatusChange = async (next: TicketStatus) => {
    if (!detail) {
      return;
    }
    setStatusSaving(true);
    try {
      await supportService.updateTicket(detail.id, { status: next });
      setDetail((prev) => (prev ? { ...prev, status: next } : prev));
      message.success('Status updated');
      reload();
    } catch (err) {
      message.error(getErrorMessage(err, 'Could not update the status.'));
    } finally {
      setStatusSaving(false);
    }
  };

  const handleAssignToMe = async () => {
    if (!detail) {
      return;
    }
    setAssigning(true);
    try {
      await supportService.updateTicket(detail.id, { assignToMe: true });
      setDetail((prev) =>
        prev ? { ...prev, assignedToId: managerId ?? prev.assignedToId } : prev,
      );
      message.success('Assigned to you');
      reload();
    } catch (err) {
      message.error(getErrorMessage(err, 'Could not assign the ticket.'));
    } finally {
      setAssigning(false);
    }
  };

  const columns: ProColumns<SupportTicket>[] = [
    {
      title: 'Subject',
      dataIndex: 'subject',
      ellipsis: true,
      render: (_, record) => (
        <Button type="link" style={{ padding: 0 }} onClick={() => openTicket(record.id)}>
          {record.subject}
        </Button>
      ),
    },
    {
      title: 'Customer',
      dataIndex: 'customerName',
      search: false,
      render: (_, record) => record.customerName ?? '—',
    },
    {
      title: 'Category',
      dataIndex: 'category',
      valueType: 'select',
      valueEnum: categoryValueEnum,
      render: (_, record) => <TicketCategoryTag category={record.category} />,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statusValueEnum,
      render: (_, record) => <TicketStatusTag status={record.status} />,
    },
    {
      title: 'Updated',
      dataIndex: 'updatedAt',
      valueType: 'dateTime',
      search: false,
      render: (_, record) => {
        const when = record.lastMessageAt ?? record.updatedAt ?? record.createdAt;
        return when ? new Date(when).toLocaleString() : '—';
      },
    },
  ];

  const assignedToMe = detail?.assignedToId && managerId && detail.assignedToId === managerId;

  return (
    <div>
      <ProTable<SupportTicket>
        headerTitle="Support Tickets"
        actionRef={actionRef}
        rowKey="id"
        search={{ labelWidth: 100, searchText: 'Search', resetText: 'Reset' }}
        toolBarRender={() => [
          <Segmented<AssignedFilter>
            key="assigned"
            value={assignedFilter}
            onChange={(value) => {
              setAssignedFilter(value);
              actionRef.current?.reload();
            }}
            options={[
              { label: 'All tickets', value: 'all' },
              { label: 'Assigned to me', value: 'mine' },
            ]}
          />,
        ]}
        request={async (params) => {
          const query: ManagerTicketListParams = {
            page: params.current,
            limit: params.pageSize,
            status: params.status as TicketStatus | undefined,
            category: params.category as TicketCategory | undefined,
            assignedToMe: assignedFilterRef.current === 'mine' ? true : undefined,
          };
          try {
            const result = await supportService.listTickets(query);
            return { data: result.data, success: true, total: result.total };
          } catch (err) {
            message.error(getErrorMessage(err, 'Unable to load support tickets.'));
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
      />

      <Drawer
        title={detail?.subject ?? 'Ticket'}
        width={screens.md ? 600 : '100%'}
        open={detail !== undefined || detailLoading}
        onClose={() => setDetail(undefined)}
        destroyOnClose
        styles={{ body: { display: 'flex', flexDirection: 'column' } }}
      >
        {detail && (
          <>
            <Space wrap style={{ marginBottom: 12, rowGap: 8 }}>
              <TicketCategoryTag category={detail.category} />
              {detail.customerName && <Text type="secondary">{detail.customerName}</Text>}
            </Space>
            <Space wrap style={{ marginBottom: 16, rowGap: 8 }}>
              <Select<TicketStatus>
                value={detail.status as TicketStatus}
                style={{ width: 160 }}
                options={statusOptions}
                loading={statusSaving}
                onChange={handleStatusChange}
              />
              <Button loading={assigning} disabled={Boolean(assignedToMe)} onClick={handleAssignToMe}>
                {assignedToMe ? 'Assigned to you' : 'Assign to me'}
              </Button>
              {detail.assignedToName && !assignedToMe && (
                <Text type="secondary">Assigned to {detail.assignedToName}</Text>
              )}
            </Space>
          </>
        )}
        <div style={{ flex: 1, minHeight: 0 }}>
          <TicketThread
            messages={detail?.messages ?? []}
            viewerRole="staff"
            loading={detailLoading}
            sending={sending}
            disabled={isTicketClosed(detail?.status)}
            disabledHint="Re-open the ticket (set status to Open or In Progress) to reply."
            onSend={handleReply}
          />
        </div>
      </Drawer>
    </div>
  );
};
