import React, { useRef, useState } from 'react';
import { Button, message, Popconfirm, Space, Tag } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import {
  ModalForm,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { customerService } from '../../services/customerService';
import type { CreateCustomerInput, Customer, UpdateCustomerInput } from '../../services/customerService';

const getErrorMessage = (error: unknown, fallback: string) => {
  const response = (error as { response?: { data?: { error?: unknown; message?: unknown } } }).response;

  if (typeof response?.data?.message === 'string') {
    try {
      const details = JSON.parse(response.data.message) as unknown;

      if (Array.isArray(details)) {
        const messages = details
          .map((detail) => (
            typeof detail === 'object' && detail !== null && 'message' in detail
              ? (detail as { message?: unknown }).message
              : undefined
          ))
          .filter((message): message is string => typeof message === 'string');

        if (messages.length > 0) {
          return messages.join(', ');
        }
      }
    } catch {
      return response.data.message;
    }

    return response.data.message;
  }

  if (typeof response?.data?.error === 'string') {
    return response.data.error;
  }

  return fallback;
};

const cleanUpdateFields = (fields: UpdateCustomerInput): UpdateCustomerInput => {
  const cleaned: UpdateCustomerInput = {};

  if (fields.fullName?.trim()) {
    cleaned.fullName = fields.fullName.trim();
  }

  if (fields.email?.trim()) {
    cleaned.email = fields.email.trim();
  }

  if (fields.password?.trim()) {
    cleaned.password = fields.password;
  }

  if (fields.status) {
    cleaned.status = fields.status;
  }

  if (typeof fields.isActive === 'boolean') {
    cleaned.isActive = fields.isActive;
  }

  return cleaned;
};

const statusColorMap: Record<string, string> = {
  Active: 'success',
  Pending_Approval: 'processing',
  Suspended: 'warning',
  Rejected: 'error',
  Inactive: 'default',
};

export const ManageCustomers: React.FC = () => {
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [createModalVisible, handleCreateModalVisible] = useState(false);
  const [updateModalVisible, handleUpdateModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<Customer>();

  const handleAdd = async (fields: CreateCustomerInput) => {
    const hide = message.loading('Adding customer...');

    try {
      await customerService.createCustomer({
        fullName: fields.fullName.trim(),
        email: fields.email.trim(),
        password: fields.password,
      });
      hide();
      message.success('Customer added successfully');
      handleCreateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Adding customer failed, please try again.'));
      return false;
    }
  };

  const handleUpdate = async (fields: UpdateCustomerInput) => {
    if (!currentRow?.id) {
      return false;
    }

    const hide = message.loading('Updating customer...');

    try {
      await customerService.updateCustomer(currentRow.id, cleanUpdateFields(fields));
      hide();
      message.success('Customer updated successfully');
      handleUpdateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Updating customer failed, please try again.'));
      return false;
    }
  };

  const handleDelete = async (customerId: string) => {
    const hide = message.loading('Deleting customer...');

    try {
      await customerService.deleteCustomer(customerId);
      hide();
      message.success('Customer deleted successfully');
      actionRef.current?.reload();
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Deleting customer failed, please try again.'));
    }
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
      valueType: 'select',
      valueEnum: {
        Active: { text: 'Active', status: 'Success' },
        Pending_Approval: { text: 'Pending Approval', status: 'Processing' },
        Suspended: { text: 'Suspended', status: 'Warning' },
        Rejected: { text: 'Rejected', status: 'Error' },
        Inactive: { text: 'Inactive', status: 'Default' },
      },
      render: (_, record) => {
        const status = record.status ?? (record.isActive === false ? 'Inactive' : 'Active');

        return (
          <Tag color={statusColorMap[status] ?? 'default'}>
            {status.replace('_', ' ')}
          </Tag>
        );
      },
    },
    {
      title: 'Active',
      dataIndex: 'isActive',
      valueType: 'select',
      valueEnum: {
        true: { text: 'Active', status: 'Success' },
        false: { text: 'Inactive', status: 'Default' },
      },
      render: (_, record) => (
        <Tag color={record.isActive === false ? 'default' : 'success'}>
          {record.isActive === false ? 'Inactive' : 'Active'}
        </Tag>
      ),
    },
    {
      title: 'Created',
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      search: false,
    },
    {
      title: 'Actions',
      dataIndex: 'option',
      valueType: 'option',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => {
              setCurrentRow(record);
              handleUpdateModalVisible(true);
            }}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure you want to delete this customer?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <ProTable<Customer>
        headerTitle="Customer Accounts"
        actionRef={actionRef}
        rowKey="id"
        search={{
          labelWidth: 120,
          searchText: 'Search',
          resetText: 'Reset',
        }}
        toolBarRender={() => [
          <Button
            type="primary"
            key="primary"
            onClick={() => handleCreateModalVisible(true)}
          >
            <PlusOutlined /> Add Customer
          </Button>,
        ]}
        request={async (params) => {
          const isActive = params.isActive === 'true'
            ? true
            : params.isActive === 'false'
              ? false
              : undefined;

          const result = await customerService.listCustomers({
            current: params.current,
            pageSize: params.pageSize,
            fullName: params.fullName ? String(params.fullName) : undefined,
            email: params.email ? String(params.email) : undefined,
            status: params.status ? String(params.status) : undefined,
            isActive,
          });

          return {
            data: result.data,
            success: true,
            total: result.total,
          };
        }}
        columns={columns}
      />

      <ModalForm<CreateCustomerInput>
        title="Add New Customer"
        open={createModalVisible}
        onOpenChange={handleCreateModalVisible}
        onFinish={handleAdd}
        modalProps={{
          destroyOnClose: true,
          maskClosable: false,
          okText: 'Add',
          cancelText: 'Cancel',
        }}
        submitter={{
          searchConfig: {
            submitText: 'Add',
            resetText: 'Cancel',
          },
        }}
      >
        <ProFormText
          name="fullName"
          label="Full Name"
          rules={[
            { required: true, message: 'Please enter full name.' },
            { min: 2, message: 'Minimum 2 characters' },
          ]}
        />
        <ProFormText
          name="email"
          label="Email Address"
          rules={[
            { required: true, message: 'Please enter email.' },
            { type: 'email', message: 'Valid email required' },
          ]}
        />
        <ProFormText.Password
          name="password"
          label="Password"
          rules={[
            { required: true, message: 'Please enter password.' },
            { min: 8, message: 'Minimum 8 characters' },
          ]}
        />
      </ModalForm>

      <ModalForm<UpdateCustomerInput>
        title="Update Customer"
        open={updateModalVisible}
        onOpenChange={handleUpdateModalVisible}
        onFinish={handleUpdate}
        initialValues={{
          fullName: currentRow?.fullName,
          email: currentRow?.email,
          status: currentRow?.status,
          isActive: currentRow?.isActive ?? true,
        }}
        modalProps={{
          destroyOnClose: true,
          maskClosable: false,
          okText: 'Save',
          cancelText: 'Cancel',
        }}
        submitter={{
          searchConfig: {
            submitText: 'Save',
            resetText: 'Cancel',
          },
        }}
      >
        <ProFormText
          name="fullName"
          label="Full Name"
          rules={[{ min: 2, message: 'Minimum 2 characters' }]}
        />
        <ProFormText
          name="email"
          label="Email Address"
          rules={[{ type: 'email', message: 'Valid email required' }]}
        />
        <ProFormText.Password
          name="password"
          label="New Password"
          placeholder="Leave blank to keep current password"
          rules={[{ min: 8, message: 'Minimum 8 characters' }]}
        />
        <ProFormSelect
          name="status"
          label="Status"
          valueEnum={{
            Active: 'Active',
            Pending_Approval: 'Pending Approval',
            Suspended: 'Suspended',
            Rejected: 'Rejected',
            Inactive: 'Inactive',
          }}
        />
        <ProFormSwitch
          name="isActive"
          label="Active Status"
        />
      </ModalForm>
    </div>
  );
};
