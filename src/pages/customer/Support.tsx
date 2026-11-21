import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Drawer,
  Empty,
  Grid,
  Pagination,
  Segmented,
  Skeleton,
  message,
} from 'antd';
import {
  BankOutlined,
  CreditCardOutlined,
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
import { isTicketClosed } from '../../components/supportHelpers';
import { Pill } from '../../components/customer/primitives';
import { mb } from '../../theme/customer';
import type { Tone } from '../../theme/customer';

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

const statusTone: Record<string, Tone> = {
  Open: 'brand',
  In_Progress: 'warning',
  Resolved: 'positive',
  Closed: 'neutral',
};

const humanize = (value: string): string => value.replace(/_/g, ' ');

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

/** Support tickets, with the conversation in a drawer. */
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
    <div style={{ maxWidth: 820, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div>
          <h1 className="mb-h1">How can we help?</h1>
          <div className="mb-sub" style={{ marginTop: 4 }}>
            We usually reply within a business day.
          </div>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateOpen(true)}
          style={{
            height: 44,
            padding: '0 20px',
            borderRadius: 14,
            fontWeight: 600,
            border: 'none',
            background: mb.gradient,
            boxShadow: mb.ctaShadow,
          }}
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
        style={{ marginBottom: 18 }}
      />

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[0, 1, 2].map((index) => (
            <div key={index} className="mb-card">
              <Skeleton active paragraph={{ rows: 1 }} title={{ width: '55%' }} />
            </div>
          ))}
        </div>
      ) : data.length === 0 ? (
        <div className="mb-card" style={{ textAlign: 'center', padding: '24px 0' }}>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              statusFilter === 'All' ? 'No conversations yet' : 'No tickets match this filter'
            }
          >
            {statusFilter === 'All' && (
              <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
                Start a conversation
              </Button>
            )}
          </Empty>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {data.map((ticket) => (
            <div
              key={ticket.id}
              role="button"
              tabIndex={0}
              onClick={() => openTicket(ticket.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  openTicket(ticket.id);
                }
              }}
              className="mb-card"
              style={{
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                cursor: 'pointer',
              }}
            >
              <span
                className="mb-tile"
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 14,
                  fontSize: 18,
                  background: mb.gradient,
                  color: '#fff',
                }}
              >
                {categoryIcons[ticket.category] ?? <MessageOutlined />}
              </span>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontWeight: 600,
                    fontSize: 15,
                    color: mb.ink,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {ticket.subject}
                </div>
                <div
                  style={{
                    display: 'flex',
                    gap: 8,
                    marginTop: 6,
                    alignItems: 'center',
                    flexWrap: 'wrap',
                  }}
                >
                  <Pill variant={statusTone[ticket.status] ?? 'neutral'}>
                    {humanize(ticket.status)}
                  </Pill>
                  <span style={{ fontSize: 12, color: mb.muted }}>
                    {humanize(ticket.category)} ·{' '}
                    {timeAgo(ticket.lastMessageAt ?? ticket.updatedAt ?? ticket.createdAt)}
                  </span>
                </div>
              </div>

              {ticket.messageCount !== undefined && (
                <span
                  title={`${ticket.messageCount} messages`}
                  style={{
                    minWidth: 22,
                    height: 22,
                    padding: '0 6px',
                    borderRadius: 11,
                    background: mb.brandBg,
                    color: mb.brand,
                    fontSize: 12,
                    fontWeight: 600,
                    lineHeight: '22px',
                    textAlign: 'center',
                    flexShrink: 0,
                  }}
                >
                  {ticket.messageCount}
                </span>
              )}
              <RightOutlined style={{ color: '#c3c3d0' }} />
            </div>
          ))}
        </div>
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
        modalProps={{
          rootClassName: 'mb-portal',
          destroyOnClose: true,
          maskClosable: false,
          centered: true,
        }}
        width={480}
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

      {/* Conversation drawer */}
      <Drawer
        rootClassName="mb-portal"
        width={isMobile ? '100%' : 520}
        open={detail !== undefined || detailLoading}
        onClose={() => setDetail(undefined)}
        destroyOnClose
        title={
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: mb.ink }}>
              {detail?.subject ?? 'Ticket'}
            </div>
            {detail && (
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <Pill variant={statusTone[detail.status] ?? 'neutral'}>
                  {humanize(detail.status)}
                </Pill>
                <Pill variant="brand">{humanize(detail.category)}</Pill>
              </div>
            )}
          </div>
        }
        styles={{ body: { padding: 0, display: 'flex', flexDirection: 'column' } }}
      >
        <TicketThread
          messages={detail?.messages ?? []}
          viewerRole="customer"
          variant="customer"
          loading={detailLoading}
          sending={sending}
          disabled={isTicketClosed(detail?.status)}
          disabledHint="This ticket is closed. Open a new ticket if you still need help."
          onSend={handleReply}
        />
      </Drawer>
    </div>
  );
};
