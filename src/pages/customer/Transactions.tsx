import { useCallback, useEffect, useState } from 'react';
import { Alert, Card, Grid, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { transactionService } from '../../services/transactionService';
import type {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../../services/transactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import {
  formatCurrency,
  isCredit,
  TransactionStatusTag,
  TransactionTypeTag,
} from '../../components/transactionHelpers';

const { Title, Text } = Typography;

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

export const Transactions: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const [data, setData] = useState<Transaction[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [type, setType] = useState<TransactionType | undefined>();
  const [status, setStatus] = useState<TransactionStatus | undefined>();

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);

    try {
      const result = await transactionService.listTransactions({
        page,
        limit: pageSize,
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
  }, [page, pageSize, type, status]);

  useEffect(() => {
    load();
  }, [load]);

  const columns: ColumnsType<Transaction> = [
    {
      title: 'Date',
      dataIndex: 'createdAt',
      render: (value?: string) => (value ? new Date(value).toLocaleString() : '—'),
    },
    {
      title: 'Type',
      dataIndex: 'type',
      render: (value: string) => <TransactionTypeTag type={value} />,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      align: 'right',
      render: (value: number, record) => (
        <Text strong style={{ color: isCredit(record.type) ? '#3f8600' : '#cf1322' }}>
          {isCredit(record.type) ? '+' : '-'}
          {formatCurrency(value)}
        </Text>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (value: string) => <TransactionStatusTag status={value} />,
    },
  ];

  return (
    <div>
      <Title level={2}>Transaction History</Title>

      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 24 }} />}

      <Card>
        <Space style={{ marginBottom: 16 }} wrap>
          <Select
            allowClear
            placeholder="All types"
            style={{ width: 160 }}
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
            style={{ width: 160 }}
            options={statusOptions}
            value={status}
            onChange={(value) => {
              setStatus(value);
              setPage(1);
            }}
          />
        </Space>

        <Table<Transaction>
          rowKey="id"
          columns={columns}
          dataSource={data}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            responsive: true,
            simple: !screens.sm,
            onChange: (nextPage, nextPageSize) => {
              setPage(nextPage);
              setPageSize(nextPageSize);
            },
          }}
        />
      </Card>
    </div>
  );
};
