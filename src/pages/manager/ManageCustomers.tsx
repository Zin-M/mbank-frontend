import React, { useEffect, useRef, useState } from 'react';
import {
  Button,
  Descriptions,
  Divider,
  Drawer,
  Empty,
  List,
  message,
  Popconfirm,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd';
import {
  CrownOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  LockOutlined,
  PlusOutlined,
  UnlockOutlined,
} from '@ant-design/icons';
import {
  ModalForm,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { customerService } from '../../services/customerService';
import type {
  ChangeCustomerTierInput,
  CreateCustomerInput,
  Customer,
  CustomerDetail,
  CustomerFreezeInput,
  UpdateCustomerInput,
} from '../../services/customerService';
import { accountTierService } from '../../services/accountTierService';
import type { AccountTier } from '../../services/accountTierService';
import { managerTransactionService } from '../../services/managerTransactionService';
import type { ManagerTransaction } from '../../services/managerTransactionService';
import {
  formatCurrency,
  isCredit,
  TransactionStatusTag,
  TransactionTypeTag,
} from '../../components/transactionHelpers';

const { Text } = Typography;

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
  Frozen: 'error',
  Rejected: 'error',
  Unverified: 'default',
  Inactive: 'default',
};

export const ManageCustomers: React.FC = () => {
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [createModalVisible, handleCreateModalVisible] = useState(false);
  const [updateModalVisible, handleUpdateModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<Customer>();
  const [viewRow, setViewRow] = useState<Customer>();
  const [detail, setDetail] = useState<CustomerDetail>();
  const [detailTxns, setDetailTxns] = useState<ManagerTransaction[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [tiers, setTiers] = useState<AccountTier[]>([]);
  const [tierRow, setTierRow] = useState<Customer>();
  const [freezeRow, setFreezeRow] = useState<Customer>();
  const isUnfreezing = freezeRow?.status === 'Frozen';

  useEffect(() => {
    accountTierService
      .getTiers()
      .then(setTiers)
      .catch(() => {
        /* the tier dropdown just stays empty if this fails */
      });
  }, []);

  const tierOptions = tiers.map((tier) => ({ label: tier.name, value: tier.id }));

  const handleChangeTier = async (fields: ChangeCustomerTierInput) => {
    if (!tierRow?.id) {
      return false;
    }

    const hide = message.loading('Updating tier...');
    try {
      await customerService.changeCustomerTier(tierRow.id, {
        tierId: fields.tierId,
        reason: fields.reason?.trim() || undefined,
      });
      hide();
      message.success('Customer tier updated successfully');
      setTierRow(undefined);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(getErrorMessage(error, 'Updating tier failed, please try again.'));
      return false;
    }
  };

  const openView = async (record: Customer) => {
    setViewRow(record);
    setDetail(undefined);
    setDetailTxns([]);
    setDetailLoading(true);

    try {
      const [detailData, txns] = await Promise.all([
        customerService.getCustomer(record.id),
        managerTransactionService.listTransactions({ customerId: record.id, limit: 10 }),
      ]);
      setDetail(detailData);
      setDetailTxns(txns.data);
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to load customer details.'));
    } finally {
      setDetailLoading(false);
    }
  };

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

    const payload = cleanUpdateFields(fields);

    // Only send status when it actually changed. Re-sending the current status
    // made every edit of a Frozen customer fail validation, and re-sending
    // 'Active' overwrote who originally approved the customer. Freeze state is
    // never changed from here — that goes through the Freeze/Unfreeze action.
    if (
      payload.status === currentRow.status
      || payload.status === 'Frozen'
      || currentRow.status === 'Frozen'
    ) {
      delete payload.status;
    }

    const hide = message.loading('Updating customer...');

    try {
      await customerService.updateCustomer(currentRow.id, payload);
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

  const handleFreezeToggle = async (fields: CustomerFreezeInput) => {
    if (!freezeRow?.id) {
      return false;
    }

    const unfreezing = freezeRow.status === 'Frozen';
    const hide = message.loading(unfreezing ? 'Unfreezing account...' : 'Freezing account...');
    const data = { reason: fields.reason?.trim() || undefined };

    try {
      if (unfreezing) {
        await customerService.unfreezeCustomer(freezeRow.id, data);
      } else {
        await customerService.freezeCustomer(freezeRow.id, data);
      }
      hide();
      message.success(unfreezing ? 'Account unfrozen successfully' : 'Account frozen successfully');
      setFreezeRow(undefined);
      actionRef.current?.reload();
      return true;
    } catch (error) {
      hide();
      message.error(
        getErrorMessage(error, unfreezing ? 'Unfreezing failed, please try again.' : 'Freezing failed, please try again.'),
      );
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
      title: 'Account No.',
      dataIndex: 'accountNumber',
      search: false,
      copyable: true,
      render: (_, record) => record.accountNumber || '—',
    },
    {
      title: 'Balance',
      dataIndex: 'balance',
      search: false,
      align: 'right',
      render: (_, record) =>
        record.balance !== undefined ? formatCurrency(record.balance) : '—',
    },
    {
      title: 'Branch',
      dataIndex: 'branchName',
      search: false,
      render: (_, record) => record.branchName || '—',
    },
    {
      title: 'Tier',
      dataIndex: 'tierName',
      search: false,
      render: (_, record) => (record.tierName ? <Tag color="blue">{record.tierName}</Tag> : '—'),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: {
        Unverified: { text: 'Unverified', status: 'Default' },
        Pending_Approval: { text: 'Pending Approval', status: 'Processing' },
        Active: { text: 'Active', status: 'Success' },
        Frozen: { text: 'Frozen', status: 'Error' },
        Rejected: { text: 'Rejected', status: 'Error' },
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
      // Search-only: filters by registration date range (registeredFrom/To).
      title: 'Registered',
      dataIndex: 'registeredRange',
      valueType: 'dateRange',
      hideInTable: true,
      search: {
        transform: (value) => ({
          registeredFrom: Array.isArray(value) ? value[0] : undefined,
          registeredTo: Array.isArray(value) ? value[1] : undefined,
        }),
      },
    },
    {
      title: 'Actions',
      dataIndex: 'option',
      valueType: 'option',
      render: (_, record) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => openView(record)}>
            View
          </Button>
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
          <Button type="link" icon={<CrownOutlined />} onClick={() => setTierRow(record)}>
            Tier
          </Button>
          {/* Backend only allows Active -> Frozen and Frozen -> Active. */}
          {record.status === 'Active' && (
            <Button type="link" danger icon={<LockOutlined />} onClick={() => setFreezeRow(record)}>
              Freeze
            </Button>
          )}
          {record.status === 'Frozen' && (
            <Button type="link" icon={<UnlockOutlined />} onClick={() => setFreezeRow(record)}>
              Unfreeze
            </Button>
          )}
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
        scroll={{ x: 'max-content' }}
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
            registeredFrom: params.registeredFrom ? String(params.registeredFrom) : undefined,
            registeredTo: params.registeredTo ? String(params.registeredTo) : undefined,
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
          disabled={currentRow?.status === 'Frozen'}
          options={[
            { label: 'Unverified', value: 'Unverified' },
            { label: 'Pending Approval', value: 'Pending_Approval' },
            { label: 'Active', value: 'Active' },
            { label: 'Rejected', value: 'Rejected' },
            // Shown so a frozen customer's status still displays, but not selectable.
            { label: 'Frozen', value: 'Frozen', disabled: true },
          ]}
          extra="To freeze or unfreeze an account, use the Freeze / Unfreeze action in the table."
        />
        <ProFormSwitch
          name="isActive"
          label="Active Status"
        />
      </ModalForm>

      <ModalForm<ChangeCustomerTierInput>
        title={`Change Tier${tierRow ? ` — ${tierRow.fullName}` : ''}`}
        open={tierRow !== undefined}
        onOpenChange={(open) => {
          if (!open) setTierRow(undefined);
        }}
        onFinish={handleChangeTier}
        modalProps={{ destroyOnClose: true, maskClosable: false, okText: 'Update Tier', cancelText: 'Cancel' }}
        submitter={{ searchConfig: { submitText: 'Update Tier', resetText: 'Cancel' } }}
      >
        <ProFormSelect
          name="tierId"
          label="Account Tier"
          options={tierOptions}
          rules={[{ required: true, message: 'Please select a tier.' }]}
          placeholder={tiers.length === 0 ? 'No tiers available' : 'Select a tier'}
          extra="Manually overrides the customer's tier, bypassing automatic qualification."
        />
        <ProFormTextArea
          name="reason"
          label="Reason"
          placeholder="Optional note for the audit trail (max 500 characters)"
          fieldProps={{ maxLength: 500, showCount: true, rows: 3 }}
        />
      </ModalForm>

      <ModalForm<CustomerFreezeInput>
        title={`${isUnfreezing ? 'Unfreeze' : 'Freeze'} Account${freezeRow ? ` — ${freezeRow.fullName}` : ''}`}
        open={freezeRow !== undefined}
        onOpenChange={(open) => {
          if (!open) setFreezeRow(undefined);
        }}
        onFinish={handleFreezeToggle}
        modalProps={{
          destroyOnClose: true,
          maskClosable: false,
          okText: isUnfreezing ? 'Unfreeze' : 'Freeze',
          okButtonProps: { danger: !isUnfreezing },
          cancelText: 'Cancel',
        }}
        submitter={{ searchConfig: { submitText: isUnfreezing ? 'Unfreeze' : 'Freeze', resetText: 'Cancel' } }}
      >
        <Typography.Paragraph type="secondary">
          {isUnfreezing
            ? 'The customer will be able to deposit, withdraw and transfer again.'
            : 'A frozen customer is blocked from all deposits, withdrawals and transfers (sending and receiving) until unfrozen.'}
        </Typography.Paragraph>
        <ProFormTextArea
          name="reason"
          label="Reason"
          placeholder="Optional note for the audit trail (max 500 characters)"
          fieldProps={{ maxLength: 500, showCount: true, rows: 3 }}
        />
      </ModalForm>

      <Drawer
        title="Customer Account Detail"
        width={520}
        open={viewRow !== undefined}
        onClose={() => setViewRow(undefined)}
        destroyOnClose
      >
        <Spin spinning={detailLoading}>
          <Descriptions title="Profile" column={1} size="small" bordered>
            <Descriptions.Item label="Full Name">
              {detail?.fullName ?? viewRow?.fullName ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Email">
              {detail?.email ?? viewRow?.email ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Status">
              {(() => {
                const status = detail?.status ?? viewRow?.status;
                return status ? (
                  <Tag color={statusColorMap[status] ?? 'default'}>{status.replace('_', ' ')}</Tag>
                ) : '—';
              })()}
            </Descriptions.Item>
            {detail?.tierName && (
              <Descriptions.Item label="Tier">{detail.tierName}</Descriptions.Item>
            )}
            {detail?.branchName && (
              <Descriptions.Item label="Branch">{detail.branchName}</Descriptions.Item>
            )}
            <Descriptions.Item label="Customer ID">
              <Text copyable style={{ fontSize: 12 }}>{detail?.id ?? viewRow?.id}</Text>
            </Descriptions.Item>
          </Descriptions>

          <Descriptions title="Account" column={1} size="small" bordered style={{ marginTop: 24 }}>
            <Descriptions.Item label="Account Number">
              {detail?.accountNumber ?? '—'}
            </Descriptions.Item>
            <Descriptions.Item label="Balance">
              {detail?.balance !== undefined ? formatCurrency(detail.balance) : '—'}
            </Descriptions.Item>
          </Descriptions>

          <Divider orientation="left" style={{ marginTop: 24 }}>Recent Transactions</Divider>
          {detailTxns.length === 0 ? (
            <Empty description="No transactions" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <List
              dataSource={detailTxns}
              renderItem={(txn) => (
                <List.Item
                  extra={(
                    <Text strong style={{ color: isCredit(txn.type) ? '#3f8600' : '#cf1322' }}>
                      {isCredit(txn.type) ? '+' : '-'}
                      {formatCurrency(txn.amount)}
                    </Text>
                  )}
                >
                  <List.Item.Meta
                    title={(
                      <Space size={4} wrap>
                        <TransactionTypeTag type={txn.type} />
                        <TransactionStatusTag status={txn.status} />
                      </Space>
                    )}
                    description={txn.createdAt ? new Date(txn.createdAt).toLocaleString() : undefined}
                  />
                </List.Item>
              )}
            />
          )}
        </Spin>
      </Drawer>
    </div>
  );
};
