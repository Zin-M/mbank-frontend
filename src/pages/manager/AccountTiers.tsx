import React, { useRef, useState } from 'react';
import { Button, message, Popconfirm, Space, Tag, Typography } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  ProTable,
  ModalForm,
  ProFormText,
  ProFormDigit,
  ProFormSwitch,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { accountTierService } from '../../services/accountTierService';
import type {
  AccountTier,
  CreateAccountTierInput,
  UpdateAccountTierInput,
} from '../../services/accountTierService';
import { getErrorMessage } from '../../services/apiResponseUtils';
import { formatCurrency } from '../../components/transactionHelpers';
import { useAppStore } from '../../store/useAppStore';

const { Text } = Typography;

// A limit of 0 means "fall back to the global default" per the API.
const renderLimit = (value: number | undefined, currency: boolean) => {
  if (value === undefined) {
    return '—';
  }
  if (value === 0) {
    return <Text type="secondary">Global default</Text>;
  }
  return currency ? formatCurrency(value) : value.toLocaleString();
};

// Send only the fields present so an untouched edit never overwrites a value.
const cleanTierFields = (fields: UpdateAccountTierInput): UpdateAccountTierInput => {
  const cleaned: UpdateAccountTierInput = {};
  if (fields.name?.trim()) cleaned.name = fields.name.trim();
  if (typeof fields.maxDailyAmount === 'number') cleaned.maxDailyAmount = fields.maxDailyAmount;
  if (typeof fields.maxDailyCount === 'number') cleaned.maxDailyCount = fields.maxDailyCount;
  if (typeof fields.requiresStepUpAuth === 'boolean') cleaned.requiresStepUpAuth = fields.requiresStepUpAuth;
  if (typeof fields.qualifyingDepositVolume === 'number') cleaned.qualifyingDepositVolume = fields.qualifyingDepositVolume;
  if (typeof fields.qualifyingAccountDays === 'number') cleaned.qualifyingAccountDays = fields.qualifyingAccountDays;
  if (typeof fields.qualifyingTxCount === 'number') cleaned.qualifyingTxCount = fields.qualifyingTxCount;
  return cleaned;
};

export const AccountTiers: React.FC = () => {
  const { managerInfo } = useAppStore();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [createModalVisible, handleCreateModalVisible] = useState(false);
  const [updateModalVisible, handleUpdateModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<AccountTier>();

  const isAdmin = managerInfo?.role === 'Admin';

  const handleAdd = async (fields: CreateAccountTierInput) => {
    const hide = message.loading('Adding tier...');
    try {
      await accountTierService.createTier({ ...fields, name: fields.name.trim() });
      hide();
      message.success('Tier added successfully');
      handleCreateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Adding tier failed, please try again.'));
      return false;
    }
  };

  const handleUpdate = async (fields: UpdateAccountTierInput) => {
    if (!currentRow?.id) return false;
    const hide = message.loading('Saving tier...');
    try {
      await accountTierService.updateTier(currentRow.id, cleanTierFields(fields));
      hide();
      message.success('Tier saved successfully');
      handleUpdateModalVisible(false);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Saving tier failed, please try again.'));
      return false;
    }
  };

  const handleDelete = async (id: string) => {
    const hide = message.loading('Deleting tier...');
    try {
      await accountTierService.deleteTier(id);
      hide();
      message.success('Tier deleted successfully');
      actionRef.current?.reload();
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Deleting tier failed, please try again.'));
    }
  };

  const columns: ProColumns<AccountTier>[] = [
    {
      title: 'Name',
      dataIndex: 'name',
      tip: 'Search matches the tier name',
    },
    {
      title: 'Max Daily Amount',
      dataIndex: 'maxDailyAmount',
      search: false,
      align: 'right',
      render: (_, record) => renderLimit(record.maxDailyAmount, true),
    },
    {
      title: 'Max Daily Count',
      dataIndex: 'maxDailyCount',
      search: false,
      align: 'right',
      render: (_, record) => renderLimit(record.maxDailyCount, false),
    },
    {
      title: 'Step-up Auth',
      dataIndex: 'requiresStepUpAuth',
      search: false,
      render: (_, record) => (
        <Tag color={record.requiresStepUpAuth ? 'gold' : 'default'}>
          {record.requiresStepUpAuth ? 'Required' : 'No'}
        </Tag>
      ),
    },
    {
      title: 'Qualifying Deposit',
      dataIndex: 'qualifyingDepositVolume',
      search: false,
      align: 'right',
      render: (_, record) =>
        record.qualifyingDepositVolume !== undefined ? formatCurrency(record.qualifyingDepositVolume) : '—',
    },
    {
      title: 'Qualifying Days',
      dataIndex: 'qualifyingAccountDays',
      search: false,
      align: 'right',
      render: (_, record) => record.qualifyingAccountDays ?? '—',
    },
    {
      title: 'Qualifying Txns',
      dataIndex: 'qualifyingTxCount',
      search: false,
      align: 'right',
      render: (_, record) => record.qualifyingTxCount ?? '—',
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
            title="Delete this tier?"
            description="Customers on this tier must be reassigned first."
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
      <div style={{ textAlign: 'center', marginTop: 50 }}>
        <h2>Access Denied</h2>
        <p>You do not have permission to view this page. (Admin only)</p>
      </div>
    );
  }

  const tierFormFields = (
    <>
      <ProFormDigit
        name="maxDailyAmount"
        label="Max Daily Amount"
        tooltip="Daily transaction amount cap. 0 = use the global default."
        min={0}
        fieldProps={{ prefix: '$', style: { width: '100%' } }}
      />
      <ProFormDigit
        name="maxDailyCount"
        label="Max Daily Count"
        tooltip="Daily transaction count cap. 0 = use the global default."
        min={0}
        fieldProps={{ precision: 0, style: { width: '100%' } }}
      />
      <ProFormSwitch name="requiresStepUpAuth" label="Requires Step-up Auth" />
      <ProFormDigit
        name="qualifyingDepositVolume"
        label="Qualifying Deposit Volume"
        tooltip="Cumulative deposit volume to auto-qualify for this tier."
        min={0}
        fieldProps={{ prefix: '$', style: { width: '100%' } }}
      />
      <ProFormDigit
        name="qualifyingAccountDays"
        label="Qualifying Account Age (days)"
        tooltip="Minimum account age (days) to auto-qualify."
        min={0}
        fieldProps={{ precision: 0, style: { width: '100%' } }}
      />
      <ProFormDigit
        name="qualifyingTxCount"
        label="Qualifying Transaction Count"
        tooltip="Minimum completed transactions to auto-qualify."
        min={0}
        fieldProps={{ precision: 0, style: { width: '100%' } }}
      />
    </>
  );

  return (
    <div>
      <ProTable<AccountTier>
        headerTitle="Account Tiers"
        actionRef={actionRef}
        rowKey="id"
        scroll={{ x: 'max-content' }}
        search={{ labelWidth: 120, searchText: 'Search', resetText: 'Reset' }}
        toolBarRender={() => [
          <Button type="primary" key="primary" onClick={() => handleCreateModalVisible(true)}>
            <PlusOutlined /> Add Tier
          </Button>,
        ]}
        request={async (params) => {
          try {
            const result = await accountTierService.listTiers({
              page: params.current,
              limit: params.pageSize,
              search: params.name ? String(params.name) : undefined,
            });
            return { data: result.data, success: true, total: result.total };
          } catch (error) {
            message.error(getErrorMessage(error, 'Unable to load account tiers.'));
            return { data: [], success: false, total: 0 };
          }
        }}
        columns={columns}
      />

      <ModalForm<CreateAccountTierInput>
        title="Add Account Tier"
        open={createModalVisible}
        onOpenChange={handleCreateModalVisible}
        onFinish={handleAdd}
        modalProps={{ destroyOnClose: true, maskClosable: false, okText: 'Add', cancelText: 'Cancel' }}
        submitter={{ searchConfig: { submitText: 'Add', resetText: 'Cancel' } }}
      >
        <ProFormText
          name="name"
          label="Tier Name"
          rules={[
            { required: true, message: 'Please enter a tier name.' },
            { min: 2, message: 'Minimum 2 characters' },
            { max: 80, message: 'Maximum 80 characters' },
          ]}
        />
        {tierFormFields}
      </ModalForm>

      <ModalForm<UpdateAccountTierInput>
        title="Edit Account Tier"
        open={updateModalVisible}
        onOpenChange={handleUpdateModalVisible}
        onFinish={handleUpdate}
        initialValues={currentRow}
        modalProps={{ destroyOnClose: true, maskClosable: false, okText: 'Save', cancelText: 'Cancel' }}
        submitter={{ searchConfig: { submitText: 'Save', resetText: 'Cancel' } }}
      >
        <ProFormText
          name="name"
          label="Tier Name"
          rules={[
            { min: 2, message: 'Minimum 2 characters' },
            { max: 80, message: 'Maximum 80 characters' },
          ]}
        />
        {tierFormFields}
      </ModalForm>
    </div>
  );
};
