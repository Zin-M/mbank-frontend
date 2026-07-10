import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Drawer,
  Empty,
  Grid,
  Pagination,
  Segmented,
  Skeleton,
  Space,
  Typography,
  message,
} from 'antd';
import {
  BankOutlined,
  CreditCardOutlined,
  CustomerServiceOutlined,
  FrownOutlined,
  MessageOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  RightOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import {
  ModalForm,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import { supportService } from '../../services/supportService';
import type {
  CreateTicketInput,
  SupportTicket,
  TicketDetail,
  TicketStatus,
} from '../../services/supportService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { useSupportSocket } from '../../hooks/useSupportSocket';
import { TicketThread } from '../../components/TicketThread';
import { TicketCategoryTag, TicketStatusTag, isTicketClosed } from '../../components/supportHelpers';

const { Title, Text, Paragraph } = Typography;

const brandGradient = 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';

type StatusFilter = 'All' | TicketStatus;

const statusFilterOptions: { label: string; value: StatusFilter }[] = [
  { label: 'All', value: 'All' },
  { label: 'Open', value: 'Open' },
  { label: 'In Progress', value: 'In_Progress' },
  { label: 'Resolved', value: 'Resolved' },
  { label: 'Closed', value: 'Closed' },
];

const categoryValueEnum = {
  General: 'General',
  Transaction: 'Transaction',
  Account: 'Account',
  Card: 'Card',
  Complaint: 'Complaint',
  Other: 'Other',
};

const categoryIcons: Record<string, React.ReactNode> = {
  General: <MessageOutlined />,
  Transaction: <SwapOutlined />,
  Account: <BankOutlined />,
  Card: <CreditCardOutlined />,
  Complaint: <FrownOutlined />,
  Other: <QuestionCircleOutlined />,
};

// Friendly "2h ago"-style timestamps for the ticket cards.
const timeAgo = (iso?: string): string => {
  if (!iso) {
    return '';
  }
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) {
    return '';
  }
  const diff = Date.now() - then;
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
};

const PAGE_SIZE = 10;

export const Support: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [data, setData] = useState<SupportTicket[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [createOpen, setCreateOpen] = useState(false);

  const [detail, setDetail] = useState<TicketDetail | undefined>();
  const [detailLoading, setDetailLoading] = useState(false);
  const [sending, setSending] = useState(false);
  // Track the open ticket in a ref so the socket handler always sees the
  // current one without re-subscribing.
  const openTicketIdRef = useRef<string | undefined>(undefined);
  openTicketIdRef.current = detail?.id;

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const result = await supportService.listMyTickets({
        page,
        limit: PAGE_SIZE,
        status: statusFilter === 'All' ? undefined : statusFilter,
      });
      setData(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your support tickets.'));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const openTicket = useCallback(async (ticketId: string) => {
    setDetail(undefined);
    setDetailLoading(true);
    try {
      const result = await supportService.getMyTicket(ticketId);
      setDetail(result);
    } catch (err) {
      message.error(getErrorMessage(err, 'Unable to load the ticket.'));
    } finally {
      setDetailLoading(false);
    }
  }, []);

  // Silently re-pull the open thread; realtime events only carry a preview of
  // the message, so the full text must come from the API.
  const refreshOpenTicket = useCallback(async (ticketId: string) => {
    try {
      const result = await supportService.getMyTicket(ticketId);
      setDetail((prev) => (prev?.id === ticketId && result ? result : prev));
    } catch {
      /* the thread will catch up on the next open */
    }
  }, []);

  // Live updates: staff replying to one of my tickets emits support:message:new.
  useSupportSocket({
    onMessageNew: (event) => {
      if (event.ticketId && event.ticketId === openTicketIdRef.current) {
        refreshOpenTicket(event.ticketId);
      } else {
        message.info('Support replied to one of your tickets.');
      }
      load();
    },
  });

  const handleCreate = async (fields: CreateTicketInput) => {
    const hide = message.loading('Opening ticket...');
    try {
      const created = await supportService.createTicket({
        category: fields.category,
        subject: fields.subject.trim(),
        message: fields.message.trim(),
      });
      hide();
      message.success('Ticket opened — we’ll get back to you soon.');
      setCreateOpen(false);
      await load();
      if (created?.id) {
        openTicket(created.id);
      }
      return true;
    } catch (err) {
      hide();
      message.error(getErrorMessage(err, 'Could not open the ticket. Please try again.'));
      return false;
    }
  };

  const handleReply = async (text: string) => {
    if (!detail) {
      return;
    }
    setSending(true);
    try {
      await supportService.replyToMyTicket(detail.id, text);
      // Refetch: a reply on a Resolved ticket also reopens it server-side.
      await refreshOpenTicket(detail.id);
      load();
    } catch (err) {
      message.error(getErrorMessage(err, 'Could not send your reply.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div style={{ maxWidth: 760, margin: '0 auto' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 8,
        }}
      >
        <div>
          <Title level={2} style={{ marginBottom: 4 }}>
            <CustomerServiceOutlined style={{ marginRight: 10, color: '#667eea' }} />
            How can we help?
          </Title>
          <Paragraph type="secondary" style={{ marginBottom: 0 }}>
            Ask us anything about your accounts, cards or transfers — we usually reply within a
            business day.
          </Paragraph>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<PlusOutlined />}
          onClick={() => setCreateOpen(true)}
          style={{ background: brandGradient, border: 'none', boxShadow: '0 4px 14px rgba(102,126,234,0.4)' }}
        >
          New Ticket
        </Button>
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      <Segmented<StatusFilter>
        options={statusFilterOptions}
        value={statusFilter}
        onChange={(value) => {
          setStatusFilter(value);
          setPage(1);
        }}
        style={{ marginBottom: 16 }}
        block={isMobile}
      />

      {/* Ticket cards */}
      {loading ? (
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          {[0, 1, 2].map((i) => (
            <Card key={i}>
              <Skeleton active paragraph={{ rows: 1 }} title={{ width: '55%' }} />
            </Card>
          ))}
        </Space>
      ) : data.length === 0 ? (
        <Card style={{ textAlign: 'center', padding: '24px 0' }}>
          <Empty
            description={
              statusFilter === 'All'
                ? 'No conversations yet'
                : 'No tickets match this filter'
            }
          >
            {statusFilter === 'All' && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
                Start a conversation
              </Button>
            )}
          </Empty>
        </Card>
      ) : (
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          {data.map((ticket) => (
            <Card
              key={ticket.id}
              hoverable
              onClick={() => openTicket(ticket.id)}
              styles={{ body: { padding: isMobile ? 14 : '16px 20px' } }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    background: brandGradient,
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 18,
                    flexShrink: 0,
                  }}
                >
                  {categoryIcons[ticket.category] ?? <MessageOutlined />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Text strong ellipsis style={{ display: 'block', fontSize: 15 }}>
                    {ticket.subject}
                  </Text>
                  <Space size={6} wrap style={{ marginTop: 6 }}>
                    <TicketStatusTag status={ticket.status} />
                    <TicketCategoryTag category={ticket.category} />
                    <Text type="secondary" style={{ fontSize: 12 }}>
                      {timeAgo(ticket.lastMessageAt ?? ticket.updatedAt ?? ticket.createdAt)}
                    </Text>
                  </Space>
                </div>
                <Space size={10} style={{ flexShrink: 0 }}>
                  {ticket.messageCount !== undefined && (
                    <Badge
                      count={ticket.messageCount}
                      style={{ backgroundColor: '#f0f0f0', color: 'rgba(0,0,0,0.65)' }}
                      title={`${ticket.messageCount} messages`}
                    />
                  )}
                  <RightOutlined style={{ color: 'rgba(0,0,0,0.3)' }} />
                </Space>
              </div>
            </Card>
          ))}
        </Space>
      )}

      {total > PAGE_SIZE && (
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 20 }}>
          <Pagination
            current={page}
            pageSize={PAGE_SIZE}
            total={total}
            simple={isMobile}
            showSizeChanger={false}
            onChange={setPage}
          />
        </div>
      )}

      {/* New ticket */}
      <ModalForm<CreateTicketInput>
        title="Open a Support Ticket"
        open={createOpen}
        onOpenChange={setCreateOpen}
        onFinish={handleCreate}
        modalProps={{ destroyOnClose: true, maskClosable: false }}
        submitter={{ searchConfig: { submitText: 'Open Ticket', resetText: 'Cancel' } }}
      >
        <ProFormSelect
          name="category"
          label="Category"
          valueEnum={categoryValueEnum}
          rules={[{ required: true, message: 'Please choose a category.' }]}
        />
        <ProFormText
          name="subject"
          label="Subject"
          rules={[
            { required: true, message: 'Please enter a subject.' },
            { min: 3, message: 'Minimum 3 characters' },
            { max: 200, message: 'Maximum 200 characters' },
          ]}
        />
        <ProFormTextArea
          name="message"
          label="How can we help?"
          fieldProps={{ rows: 5, maxLength: 5000, showCount: true }}
          rules={[{ required: true, message: 'Please describe your issue.' }]}
        />
      </ModalForm>

      {/* Conversation */}
      <Drawer
        title={detail?.subject ?? 'Ticket'}
        width={isMobile ? '100%' : 560}
        open={detail !== undefined || detailLoading}
        onClose={() => setDetail(undefined)}
        destroyOnClose
        extra={detail ? <TicketStatusTag status={detail.status} /> : undefined}
        styles={{ body: { display: 'flex', flexDirection: 'column' } }}
      >
        {detail && (
          <Space size={4} wrap style={{ marginBottom: 12 }}>
            <TicketCategoryTag category={detail.category} />
          </Space>
        )}
        <div style={{ flex: 1, minHeight: 0 }}>
          <TicketThread
            messages={detail?.messages ?? []}
            viewerRole="customer"
            loading={detailLoading}
            sending={sending}
            disabled={isTicketClosed(detail?.status)}
            disabledHint="This ticket is closed. Open a new ticket if you still need help."
            onSend={handleReply}
          />
        </div>
      </Drawer>
    </div>
  );
};
