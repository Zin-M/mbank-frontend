import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Empty, Grid, Input, Pagination, Select, Skeleton } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { transactionService } from '../../services/transactionService';
import type {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { TransactionRow } from '../../components/customer/TransactionRow';
import { mb } from '../../theme/customer';

const typeOptions: { label: string; value: TransactionType }[] = [
  { label: 'Deposit', value: 'Deposit' },
  { label: 'Withdrawal', value: 'Withdrawal' },
  { label: 'Transfer In', value: 'Transfer_In' },
  { label: 'Transfer Out', value: 'Transfer_Out' },
];

const statusOptions: { label: string; value: TransactionStatus }[] = [
  { label: 'Pending', value: 'Pending' },
  { label: 'Completed', value: 'Completed' },
  { label: 'Failed', value: 'Failed' },
  { label: 'Rolled Back', value: 'RolledBack' },
];

const PAGE_SIZE = 20;

/** Transaction history (design 4c). */
export const Transactions: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [data, setData] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [type, setType] = useState<TransactionType | undefined>();
  const [status, setStatus] = useState<TransactionStatus | undefined>();
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);

    try {
      const result = await transactionService.listTransactions({
        page,
        limit: PAGE_SIZE,
        type,
        status,
      });
      setData(result.data);
      setTotal(result.total);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load your transactions.'));
    } finally {
      setLoading(false);
    }
  }, [page, type, status]);

  useEffect(() => {
    load();
  }, [load]);

  // The list endpoint has no text-search parameter, so the box narrows the rows
  // already on screen rather than pretending to query the whole history.
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return data;
    }
    return data.filter((item) =>
      [item.type.replace(/_/g, ' '), item.referenceId, String(item.amount), item.status]
        .filter(Boolean)
        .some((field) => (field as string).toLowerCase().includes(needle)),
    );
  }, [data, query]);

  const firstIndex = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastIndex = Math.min(page * PAGE_SIZE, total);

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 18,
        }}
      >
        <h1 className="mb-h1">Transaction History</h1>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Input
            allowClear
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            prefix={<SearchOutlined style={{ color: mb.faint }} />}
            placeholder="Search this page"
            style={{ width: 210 }}
          />
          <Select
            allowClear
            placeholder="All types"
            style={{ width: 150 }}
            options={typeOptions}
            value={type}
            onChange={(value) => {
              setType(value);
              setPage(1);
            }}
          />
          <Select
            allowClear
            placeholder="All statuses"
            style={{ width: 150 }}
            options={statusOptions}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 20 }} />}

      <div className="mb-card mb-card--flush">
        {!isMobile && (
          <div
            style={{
              display: 'flex',
              padding: '14px 22px',
              fontSize: 12,
              fontWeight: 600,
              color: mb.muted,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
              borderBottom: `1px solid ${mb.canvas}`,
            }}
          >
            <div style={{ flex: 2.4 }}>Transaction</div>
            <div style={{ flex: 1.6 }}>Date</div>
            <div style={{ flex: 1 }}>Status</div>
            <div style={{ flex: 1, textAlign: 'right' }}>Amount</div>
          </div>
        )}

        {loading ? (
          <div style={{ padding: 22 }}>
            <Skeleton active paragraph={{ rows: 5 }} title={false} />
          </div>
        ) : rows.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={query ? 'Nothing on this page matches your search' : 'No transactions yet'}
            style={{ padding: '36px 0' }}
          />
        ) : (
          <div style={{ padding: isMobile ? '0 16px' : 0 }}>
            {rows.map((item, index) => (
              <TransactionRow
                key={item.id}
                item={item}
                variant={isMobile ? 'compact' : 'table'}
                last={index === rows.length - 1}
              />
            ))}
          </div>
        )}
      </div>

      {total > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 16,
            fontSize: 13,
            color: mb.muted,
          }}
        >
          <span>
            Showing {firstIndex}–{lastIndex} of {total}
          </span>
          {total > PAGE_SIZE && (
            <Pagination
              current={page}
              pageSize={PAGE_SIZE}
              total={total}
              simple={isMobile}
              showSizeChanger={false}
              onChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );
};
