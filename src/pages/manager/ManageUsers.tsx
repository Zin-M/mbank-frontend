import React, { useRef, useState, useEffect } from 'react';
import { Button, message, Tag, Space, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  ProTable,
  ModalForm,
  ProFormText,
  ProFormSelect,
  ProFormSwitch,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { managerService } from '../../services/managerService';
import type { Manager, Branch, CreateManagerInput, UpdateManagerInput } from '../../services/managerService';
import { useAppStore } from '../../store/useAppStore';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

const isUuid = (value: unknown): value is string => (
  typeof value === 'string' && uuidPattern.test(value)
);

const cleanUpdateFields = (fields: UpdateManagerInput): UpdateManagerInput => {
  const cleaned: UpdateManagerInput = {};

  if (fields.fullName?.trim()) {
    cleaned.fullName = fields.fullName.trim();
  }

  if (fields.email?.trim()) {
    cleaned.email = fields.email.trim();
  }

  if (fields.password?.trim()) {
    cleaned.password = fields.password;
  }

  if (fields.role) {
    cleaned.role = fields.role;
  }

  if (typeof fields.isActive === 'boolean') {
    cleaned.isActive = fields.isActive;
  }

  if (isUuid(fields.branchId)) {
    cleaned.branchId = fields.branchId;
  }

  return cleaned;
};

export const ManageUsers: React.FC = () => {
  const { managerInfo } = useAppStore();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [createModalVisible, handleCreateModalVisible] = useState<boolean>(false);
  const [updateModalVisible, handleUpdateModalVisible] = useState<boolean>(false);
  const [currentRow, setCurrentRow] = useState<Manager>();

  // Role check: Only Admin can manage users
  const isAdmin = managerInfo?.role === 'Admin';

  useEffect(() => {
    // Fetch branches for the dropdowns
    const fetchBranches = async () => {
      try {
        const data = await managerService.getBranches();
        setBranches(data);
      } catch (error) {
        console.error('Failed to fetch branches', error);
      }
    };
    if (isAdmin) {
      fetchBranches();
    }
  }, [isAdmin]);

  const branchOptions = branches.map(b => ({
    label: b.name,
    value: b.id,
  }));

  const handleAdd = async (fields: CreateManagerInput) => {
    if (!isUuid(fields.branchId)) {
      message.error('Please select a valid branch before adding a manager.');
      return false;
    }

    const hide = message.loading('Adding...');
    try {
      await managerService.createManager(fields);
      hide();
      message.success('Added successfully');
      handleCreateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      const msg = getErrorMessage(error, 'Adding failed, please try again!');
      message.error(msg);
      return false;
    }
  };

  const handleUpdate = async (fields: UpdateManagerInput) => {
    if (!currentRow?.id) return false;
    const hide = message.loading('Configuring...');
    try {
      await managerService.updateManager(currentRow.id, cleanUpdateFields(fields));
      hide();
      message.success('Configuration successful');
      handleUpdateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      const msg = getErrorMessage(error, 'Configuration failed, please try again!');
      message.error(msg);
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    const hide = message.loading('Deleting...');
    try {
      await managerService.deleteManager(id);
      hide();
      message.success('Deleted successfully, will refresh shortly');
      actionRef.current?.reload();
    } catch (error) {
      hide();
      const msg = getErrorMessage(error, 'Deletion failed, please try again!');
      message.error(msg);
    }
  };

  const columns: ProColumns<Manager>[] = [
    {
      title: 'Full Name',
      dataIndex: 'fullName',
      tip: 'The manager name',
    },
    {
      title: 'Email',
      dataIndex: 'email',
    },
    {
      title: 'Role',
      dataIndex: 'role',
      render: (_, record) => (
        <Tag color={record.role === 'Admin' ? 'red' : 'blue'}>
          {record.role.replace('_', ' ')}
        </Tag>
      ),
      valueEnum: {
        Admin: { text: 'Admin', status: 'Error' },
        Branch_Manager: { text: 'Branch Manager', status: 'Processing' },
      },
    },
    {
      title: 'Branch',
      dataIndex: 'branchId',
      render: (_, record) => {
        const branch = branches.find((b) => b.id === record.branchId);
        return branch ? branch.name : record.branchId;
      },
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      valueType: 'select',
      valueEnum: {
        true: { text: 'Active', status: 'Success' },
        false: { text: 'Inactive', status: 'Default' },
      },
      render: (_, record) => (
        <Tag color={record.isActive ? 'success' : 'default'}>
          {record.isActive ? 'Active' : 'Inactive'}
        </Tag>
      ),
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
            title="Are you sure to delete this manager?"
            onConfirm={() => handleDelete(record.id)}
            okText="Yes"
            cancelText="No"
            disabled={managerInfo?.id === record.id} // Cannot delete self
          >
            <Button
              type="link"
              danger
              icon={<DeleteOutlined />}
              disabled={managerInfo?.id === record.id}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  if (!isAdmin) {
    return (
      <div style={{ textAlign: 'center', marginTop: '50px' }}>
        <h2>Access Denied</h2>
        <p>You do not have permission to view this page. (Admin only)</p>
      </div>
    );
  }

  return (
    <div>
      <ProTable<Manager>
        headerTitle="Manager Accounts"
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
            <PlusOutlined /> Add Manager
          </Button>,
        ]}
        request={async (params) => {
          const result = await managerService.getManagers({
            current: params.current,
            pageSize: params.pageSize,
            fullName: params.fullName ? String(params.fullName) : undefined,
            email: params.email ? String(params.email) : undefined,
            role: params.role ? String(params.role) : undefined,
          });
          
          return {
            data: result.data,
            success: true,
            total: result.total,
          };
        }}
        columns={columns}
      />

      {/* CREATE MANAGER MODAL */}
      <ModalForm
        title="Add New Manager"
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
            { required: true, message: 'Please enter full name!' },
            { min: 2, message: 'Minimum 2 characters' }
          ]}
        />
        <ProFormText
          name="email"
          label="Email Address"
          rules={[
            { required: true, message: 'Please enter email!' },
            { type: 'email', message: 'Valid email required' }
          ]}
        />
        <ProFormText.Password
          name="password"
          label="Password"
          rules={[
            { required: true, message: 'Please enter password!' },
            { min: 8, message: 'Minimum 8 characters' }
          ]}
        />
        <ProFormSelect
          name="role"
          label="Role"
          rules={[{ required: true, message: 'Please select a role!' }]}
          valueEnum={{
            Admin: 'Admin',
            Branch_Manager: 'Branch Manager',
          }}
        />
        <ProFormSelect
          name="branchId"
          label="Branch"
          rules={[{ required: true, message: 'Please select a branch!' }]}
          options={branchOptions}
        />
      </ModalForm>

      {/* UPDATE MANAGER MODAL */}
      <ModalForm
        title="Update Manager"
        open={updateModalVisible}
        onOpenChange={handleUpdateModalVisible}
        onFinish={handleUpdate}
        initialValues={{
          fullName: currentRow?.fullName,
          email: currentRow?.email,
          role: currentRow?.role,
          branchId: currentRow?.branchId,
          isActive: currentRow?.isActive,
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
          disabled // Usually email is used as primary identity and isn't easily changed
        />
        <ProFormText.Password
          name="password"
          label="New Password"
          placeholder="Leave blank to keep current password"
          rules={[{ min: 8, message: 'Minimum 8 characters' }]}
        />
        <ProFormSelect
          name="role"
          label="Role"
          valueEnum={{
            Admin: 'Admin',
            Branch_Manager: 'Branch Manager',
          }}
        />
        <ProFormSelect
          name="branchId"
          label="Branch"
          options={branchOptions}
        />
        <ProFormSwitch
          name="isActive"
          label="Active Status"
        />
      </ModalForm>
    </div>
  );
};
