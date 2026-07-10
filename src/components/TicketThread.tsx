import { useEffect, useRef, useState } from 'react';
import { Button, Empty, Input, Spin, Typography } from 'antd';
import { SendOutlined } from '@ant-design/icons';
import type { SenderRole, TicketMessage } from '../services/supportService';

const { Text } = Typography;

interface TicketThreadProps {
  messages: TicketMessage[];
  /** The role of the person viewing the thread; their messages align right. */
  viewerRole: SenderRole;
  loading?: boolean;
  sending?: boolean;
  /** When true the reply box is hidden (e.g. the ticket is resolved/closed). */
  disabled?: boolean;
  disabledHint?: string;
  onSend: (text: string) => void | Promise<void>;
}

const bubbleColors: Record<'own' | 'other', { bg: string; color: string }> = {
  own: { bg: '#1677ff', color: '#fff' },
  other: { bg: '#f0f0f0', color: 'rgba(0,0,0,0.88)' },
};

const roleLabel = (role: SenderRole): string => (role === 'staff' ? 'Support' : 'Customer');

export const TicketThread: React.FC<TicketThreadProps> = ({
  messages,
  viewerRole,
  loading,
  sending,
  disabled,
  disabledHint,
  onSend,
}) => {
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Spin spinning={Boolean(loading)}>
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '8px 4px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            minHeight: 200,
          }}
        >
          {messages.length === 0 && !loading ? (
            <Empty description="No messages yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            messages.map((msg) => {
              const isOwn = msg.senderRole === viewerRole;
              const palette = bubbleColors[isOwn ? 'own' : 'other'];
              return (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: isOwn ? 'flex-end' : 'flex-start',
                    maxWidth: '78%',
                  }}
                >
                  <div
                    style={{
                      fontSize: 12,
                      color: 'rgba(0,0,0,0.45)',
                      marginBottom: 2,
                      textAlign: isOwn ? 'right' : 'left',
                    }}
                  >
                    {msg.senderName ?? roleLabel(msg.senderRole)}
                    {msg.createdAt ? ` · ${new Date(msg.createdAt).toLocaleString()}` : ''}
                  </div>
                  <div
                    style={{
                      background: palette.bg,
                      color: palette.color,
                      padding: '8px 12px',
                      borderRadius: 10,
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

      <div style={{ marginTop: 12 }}>
        {disabled ? (
          <Text type="secondary">{disabledHint ?? 'This ticket is closed.'}</Text>
        ) : (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <Input.TextArea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your message… (Enter to send, Shift+Enter for a new line)"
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
            >
              Send
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
