import React, { useRef, useState } from 'react';
import {
  Button,
  message,
  Modal,
  Popconfirm,
  Space,
  Tag,
  Typography,
} from 'antd';
import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { customerService } from '../../services/customerService';
import type { Customer } from '../../services/customerService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { useCustomerRegistrationSocket } from '../../hooks/useCustomerRegistrationSocket';

const { Text } = Typography;

export const PendingCustomers: React.FC = () => {
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [actingId, setActingId] = useState<string>();

  // Refresh the list and notify the manager whenever a new customer registers.
  useCustomerRegistrationSocket({
    onRegistered: (event) => {
      message.info(
        event.fullName
          ? `New registration from ${event.fullName} awaiting approval`
          : 'A new customer registration is awaiting approval',
      );
      actionRef.current?.reload();
    },
  });

  const handleApprove = async (record: Customer) => {
    setActingId(record.id);
    const hide = message.loading('Approving registration...');

    try {
      await customerService.approveCustomer(record.id);
      hide();
      message.success(`${record.fullName} approved`);
      actionRef.current?.reload();
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Approving registration failed, please try again.'));
    } finally {
      setActingId(undefined);
    }
  };

  const handleReject = async (record: Customer) => {
    setActingId(record.id);
    const hide = message.loading('Rejecting registration...');

    try {
      await customerService.rejectCustomer(record.id);
      hide();
      message.success(`${record.fullName} rejected`);
      actionRef.current?.reload();
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Rejecting registration failed, please try again.'));
    } finally {
      setActingId(undefined);
    }
  };

  const confirmReject = (record: Customer) => {
    Modal.confirm({
      title: 'Reject registration?',
      content: `${record.fullName} (${record.email}) will not be able to access their account.`,
      okText: 'Reject',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: () => handleReject(record),
    });
  };

  const columns: ProColumns<Customer>[] = [
    {
      title: 'Full Name',
      dataIndex: 'fullName',
    },
    {
      title: 'Email',
      dataIndex: 'email',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      search: false,
      render: (_, record) => (
        <Tag color="processing">{(record.status ?? 'Pending_Approval').replace('_', ' ')}</Tag>
      ),
    },
    {
      title: 'Registered',
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      search: false,
    },
    {
      title: 'Customer ID',
      dataIndex: 'id',
      search: false,
      render: (_, record) => (
        <Text copyable style={{ fontSize: 12 }}>{record.id}</Text>
      ),
    },
    {
      title: 'Actions',
      dataIndex: 'option',
      valueType: 'option',
      render: (_, record) => (
        <Space>
          <Popconfirm
            title="Approve this registration?"
            onConfirm={() => handleApprove(record)}
            okText="Approve"
            cancelText="Cancel"
          >
            <Button
              type="link"
              icon={<CheckOutlined />}
              loading={actingId === record.id}
            >
              Approve
            </Button>
          </Popconfirm>
          <Button
            type="link"
            danger
            icon={<CloseOutlined />}
            loading={actingId === record.id}
            onClick={() => confirmReject(record)}
          >
            Reject
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <ProTable<Customer>
      headerTitle="Pending Registrations"
      actionRef={actionRef}
      rowKey="id"
      search={{
        labelWidth: 120,
        searchText: 'Search',
        resetText: 'Reset',
      }}
      request={async (params) => {
        const result = await customerService.listPendingCustomers({
          current: params.current,
          pageSize: params.pageSize,
          fullName: params.fullName ? String(params.fullName) : undefined,
          email: params.email ? String(params.email) : undefined,
        });

        return {
          data: result.data,
          success: true,
          total: result.total,
        };
      }}
      columns={columns}
    />
  );
};
