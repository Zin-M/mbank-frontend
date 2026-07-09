import React, { useRef } from 'react';
import { Button, message, Popconfirm, Tag, Typography } from 'antd';
import { RollbackOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { managerTransactionService } from '../../services/managerTransactionService';
import type { ManagerTransaction } from '../../services/managerTransactionService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import {
  formatCurrency,
  isCredit,
  TransactionStatusTag,
  TransactionTypeTag,
} from '../../components/transactionHelpers';

const { Text } = Typography;

export const ManageTransactions: React.FC = () => {
  const actionRef = useRef<ActionType>(null);

  const handleRollback = async (transactionId: string) => {
    const hide = message.loading('Rolling back transaction…', 0);

    try {
      await managerTransactionService.rollbackTransaction(transactionId);
      hide();
      message.success('Transaction rolled back successfully.');
      actionRef.current?.reload();
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Rollback failed, please try again.'));
    }
  };

  const columns: ProColumns<ManagerTransaction>[] = [
    {
      title: 'Date',
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      search: false,
    },
    {
      title: 'Account',
      dataIndex: 'accountNumber',
      copyable: true,
      render: (_, record) => record.accountNumber || '—',
    },
    {
      title: 'Customer',
      dataIndex: 'customerName',
      search: false,
      render: (_, record) => record.customerName || '—',
    },
    {
      title: 'Type',
      dataIndex: 'type',
      valueType: 'select',
      valueEnum: {
        Deposit: { text: 'Deposit' },
        Withdrawal: { text: 'Withdrawal' },
        Transfer_In: { text: 'Transfer In' },
        Transfer_Out: { text: 'Transfer Out' },
        Reversal_Credit: { text: 'Reversal Credit' },
        Reversal_Debit: { text: 'Reversal Debit' },
      },
      render: (_, record) => <TransactionTypeTag type={record.type} />,
    },
    {
      title: 'Amount',
      dataIndex: 'amount',
      search: false,
      align: 'right',
      render: (_, record) => (
        <Text strong style={{ color: isCredit(record.type) ? '#3f8600' : '#cf1322' }}>
          {isCredit(record.type) ? '+' : '-'}
          {formatCurrency(record.amount)}
        </Text>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: {
        Pending: { text: 'Pending' },
        Completed: { text: 'Completed' },
        Failed: { text: 'Failed' },
        RolledBack: { text: 'Rolled Back' },
      },
      render: (_, record) => <TransactionStatusTag status={record.status} />,
    },
    {
      title: 'Actions',
      dataIndex: 'option',
      valueType: 'option',
      render: (_, record) => {
        if (record.status !== 'Completed') {
          return <Tag color="default">No action</Tag>;
        }

        return (
          <Popconfirm
            title="Roll back this transaction?"
            description="This reverses the transaction and its balance effects. This cannot be undone."
            okText="Roll back"
            okButtonProps={{ danger: true }}
            cancelText="Cancel"
            onConfirm={() => handleRollback(record.id)}
          >
            <Button type="link" danger icon={<RollbackOutlined />}>
              Rollback
            </Button>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <div>
      <ProTable<ManagerTransaction>
        headerTitle="Transaction Management"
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
            const result = await managerTransactionService.listTransactions({
              page: params.current,
              limit: params.pageSize,
              type: params.type || undefined,
              status: params.status || undefined,
              accountNumber: params.accountNumber ? String(params.accountNumber) : undefined,
            });

            return {
              data: result.data,
              success: true,
              total: result.total,
            };
          } catch (error) {
            message.error(getErrorMessage(error, 'Unable to load transactions.'));
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
      />
    </div>
  );
};
