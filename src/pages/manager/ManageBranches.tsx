import React, { useRef, useState } from 'react';
import { Button, message, Space, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  ProTable,
  ModalForm,
  ProFormText,
  ProFormTextArea,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { branchService } from '../../services/branchService';
import type {
  Branch,
  CreateBranchInput,
  UpdateBranchInput,
} from '../../services/branchService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { useAppStore } from '../../store/useAppStore';

// Only send fields the user actually filled in, so an empty edit field never
// blanks out an existing value. Address is nullable, so a cleared field is
// sent as null to explicitly remove it.
const cleanUpdateFields = (fields: UpdateBranchInput): UpdateBranchInput => {
  const cleaned: UpdateBranchInput = {};

  if (fields.name?.trim()) {
    cleaned.name = fields.name.trim();
  }

  if (fields.address !== undefined) {
    const address = fields.address?.trim();
    cleaned.address = address ? address : undefined;
  }

  return cleaned;
};

export const ManageBranches: React.FC = () => {
  const { managerInfo } = useAppStore();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [createModalVisible, handleCreateModalVisible] = useState<boolean>(false);
  const [updateModalVisible, handleUpdateModalVisible] = useState<boolean>(false);
  const [currentRow, setCurrentRow] = useState<Branch>();

  // Role check: Only Admin can manage branches
  const isAdmin = managerInfo?.role === 'Admin';

  const handleAdd = async (fields: CreateBranchInput) => {
    const hide = message.loading('Adding...');
    try {
      await branchService.createBranch({
        name: fields.name.trim(),
        address: fields.address?.trim() || undefined,
      });
      hide();
      message.success('Added successfully');
      handleCreateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Adding failed, please try again!'));
      return false;
    }
  };

  const handleUpdate = async (fields: UpdateBranchInput) => {
    if (!currentRow?.id) return false;
    const hide = message.loading('Configuring...');
    try {
      await branchService.updateBranch(currentRow.id, cleanUpdateFields(fields));
      hide();
      message.success('Configuration successful');
      handleUpdateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Configuration failed, please try again!'));
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    const hide = message.loading('Deleting...');
    try {
      await branchService.deleteBranch(id);
      hide();
      message.success('Deleted successfully, will refresh shortly');
      actionRef.current?.reload();
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Deletion failed, please try again!'));
    }
  };

  const columns: ProColumns<Branch>[] = [
    {
      title: 'Name',
      dataIndex: 'name',
      tip: 'Search matches branch name or address',
    },
    {
      title: 'Address',
      dataIndex: 'address',
      search: false,
      render: (_, record) => record.address || '-',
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
            title="Are you sure to delete this branch?"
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
      <ProTable<Branch>
        headerTitle="Branches"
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
            <PlusOutlined /> Add Branch
          </Button>,
        ]}
        request={async (params) => {
          const result = await branchService.listBranches({
            page: params.current,
            limit: params.pageSize,
            search: params.name ? String(params.name) : undefined,
          });

          return {
            data: result.data,
            success: true,
            total: result.total,
          };
        }}
        columns={columns}
      />

      {/* CREATE BRANCH MODAL */}
      <ModalForm
        title="Add New Branch"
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
          name="name"
          label="Branch Name"
          rules={[
            { required: true, message: 'Please enter branch name!' },
            { min: 2, message: 'Minimum 2 characters' },
            { max: 120, message: 'Maximum 120 characters' },
          ]}
        />
        <ProFormTextArea
          name="address"
          label="Address"
          fieldProps={{ maxLength: 255, showCount: true }}
        />
      </ModalForm>

      {/* UPDATE BRANCH MODAL */}
      <ModalForm
        title="Update Branch"
        open={updateModalVisible}
        onOpenChange={handleUpdateModalVisible}
        onFinish={handleUpdate}
        initialValues={{
          name: currentRow?.name,
          address: currentRow?.address,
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
          name="name"
          label="Branch Name"
          rules={[
            { min: 2, message: 'Minimum 2 characters' },
            { max: 120, message: 'Maximum 120 characters' },
          ]}
        />
        <ProFormTextArea
          name="address"
          label="Address"
          fieldProps={{ maxLength: 255, showCount: true }}
        />
      </ModalForm>
    </div>
  );
};
