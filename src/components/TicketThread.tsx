import { useEffect, useRef, useState } from 'react';
import { Button, Empty, Input, Spin, Typography } from 'antd';
import { SendOutlined } from '@ant-design/icons';
import type { SenderRole, TicketMessage } from '../services/supportService';
import { mb } from '../theme/customer';

const { Text } = Typography;

/**
 * `customer` is the customer portal's conversation drawer — gradient own-bubbles
 * on the #f4f5f9 canvas with a white composer bar. `default` is the original
 * look, still used by the manager console.
 */
type ThreadVariant = 'default' | 'customer';

interface TicketThreadProps {
  messages: TicketMessage[];
  /** The role of the person viewing the thread; their messages align right. */
  viewerRole: SenderRole;
  loading?: boolean;
  sending?: boolean;
  /** When true the reply box is hidden (e.g. the ticket is resolved/closed). */
  disabled?: boolean;
  disabledHint?: string;
  variant?: ThreadVariant;
  onSend: (text: string) => void | Promise<void>;
}

const roleLabel = (role: SenderRole): string => (role === 'staff' ? 'Support' : 'Customer');

const bubbleStyle = (
  variant: ThreadVariant,
  isOwn: boolean,
): React.CSSProperties => {
  if (variant !== 'customer') {
    return {
      background: isOwn ? '#1677ff' : '#f0f0f0',
      color: isOwn ? '#fff' : 'rgba(0,0,0,0.88)',
      padding: '8px 12px',
      borderRadius: 10,
    };
  }

  return isOwn
    ? {
        background: mb.gradient,
        color: '#fff',
        padding: '11px 14px',
        borderRadius: '16px 16px 4px 16px',
      }
    : {
        background: mb.surface,
        color: mb.ink,
        padding: '11px 14px',
        borderRadius: '16px 16px 16px 4px',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
      };
};

export const TicketThread: React.FC<TicketThreadProps> = ({
  messages,
  viewerRole,
  loading,
  sending,
  disabled,
  disabledHint,
  variant = 'default',
  onSend,
}) => {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const isCustomer = variant === 'customer';

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async () => {
    const text = draft.trim();
    if (!text || sending) {
      return;
    }
    await onSend(text);
    setDraft('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <Spin spinning={Boolean(loading)} wrapperClassName="mb-thread-spin">
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: isCustomer ? '20px 22px' : '8px 4px',
            display: 'flex',
            flexDirection: 'column',
            gap: isCustomer ? 14 : 12,
            minHeight: 200,
          }}
        >
          {messages.length === 0 && !loading ? (
            <Empty description="No messages yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            messages.map((msg) => {
              const isOwn = msg.senderRole === viewerRole;
              return (
                <div
                  key={msg.id}
                  style={{ alignSelf: isOwn ? 'flex-end' : 'flex-start', maxWidth: '78%' }}
                >
                  <div
                    style={{
                      fontSize: isCustomer ? 11 : 12,
                      color: isCustomer ? mb.muted : 'rgba(0,0,0,0.45)',
                      marginBottom: 4,
                      textAlign: isOwn ? 'right' : 'left',
                    }}
                  >
                    {msg.senderName ?? roleLabel(msg.senderRole)}
                    {msg.createdAt ? ` · ${new Date(msg.createdAt).toLocaleString()}` : ''}
                  </div>
                  <div
                    style={{
                      ...bubbleStyle(variant, isOwn),
                      fontSize: 14,
                      lineHeight: 1.5,
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                    }}
                  >
                    {msg.body}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      </Spin>

      <div
        style={
          isCustomer
            ? {
                background: mb.surface,
                borderTop: `1px solid ${mb.border}`,
                padding: '14px 18px',
              }
            : { marginTop: 12 }
        }
      >
        {disabled ? (
          <Text type="secondary">{disabledHint ?? 'This ticket is closed.'}</Text>
        ) : (
          <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
            <Input.TextArea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={
                isCustomer
                  ? 'Type your message…'
                  : 'Type your message… (Enter to send, Shift+Enter for a new line)'
              }
              autoSize={{ minRows: 1, maxRows: 4 }}
              maxLength={5000}
              onPressEnter={(e) => {
                if (!e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              loading={sending}
              disabled={!draft.trim()}
              onClick={handleSend}
              style={
                isCustomer
                  ? {
                      width: 46,
                      height: 46,
                      flexShrink: 0,
                      border: 'none',
                      borderRadius: 14,
                      background: mb.gradient,
                      boxShadow: mb.ctaShadow,
                    }
                  : undefined
              }
            >
              {isCustomer ? undefined : 'Send'}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
