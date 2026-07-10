import { Tag } from 'antd';

const statusColors: Record<string, string> = {
  Open: 'blue',
  In_Progress: 'gold',
  Resolved: 'green',
  Closed: 'default',
};

const categoryColors: Record<string, string> = {
  General: 'default',
  Transaction: 'geekblue',
  Account: 'cyan',
  Card: 'purple',
  Complaint: 'volcano',
  Other: 'default',
};

const humanize = (value: string): string => value.replace(/_/g, ' ');

export const TicketStatusTag: React.FC<{ status: string }> = ({ status }) => (
  <Tag color={statusColors[status] ?? 'default'}>{humanize(status)}</Tag>
);

export const TicketCategoryTag: React.FC<{ category: string }> = ({ category }) => (
  <Tag color={categoryColors[category] ?? 'default'}>{humanize(category)}</Tag>
);

/**
 * A ticket is read-only only once Closed — replying to a Resolved ticket is
 * allowed and reopens the conversation server-side.
 */
export const isTicketClosed = (status?: string): boolean => status === 'Closed';
