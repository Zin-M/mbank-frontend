import { useCallback, useEffect, useState } from 'react';
import {
  Button,
  Card,
  Empty,
  Form,
  Input,
  List,
  message,
  Modal,
  Popconfirm,
  Spin,
  Tag,
  Tooltip,
  Typography,
} from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { beneficiaryService } from '../services/beneficiaryService';
import type { Beneficiary } from '../services/beneficiaryService';
import { getErrorMessage } from '../services/apiResponseUtils';

const { Text } = Typography;

// Groups the account number into blocks of four, card-number style.
const formatAccountNumber = (value: string): string =>
  value.replace(/(.{4})/g, '$1 ').trim();

interface BeneficiaryPickerProps {
  // Called with the beneficiary's account number when a row is clicked.
  onSelect: (accountNumber: string) => void;
}

/**
 * Saved-recipients pick-list for the transfer form. Selecting a row fills the
 * recipient account number; rows whose target can't receive right now
 * (canReceive === false) are greyed out and not selectable.
 */
export const BeneficiaryPicker: React.FC<BeneficiaryPickerProps> = ({ onSelect }) => {
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<Beneficiary>();
  const [saving, setSaving] = useState(false);
  const [addForm] = Form.useForm<{ accountNumber: string; nickname: string }>();
  const [renameForm] = Form.useForm<{ nickname: string }>();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setBeneficiaries(await beneficiaryService.listBeneficiaries());
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to load saved recipients.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    const values = await addForm.validateFields();
    setSaving(true);
    try {
      await beneficiaryService.addBeneficiary(values.accountNumber.trim(), values.nickname.trim());
      message.success('Recipient saved');
      setAddOpen(false);
      addForm.resetFields();
      load();
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to save this recipient.'));
    } finally {
      setSaving(false);
    }
  };

  const handleRename = async () => {
    if (!renameTarget) {
      return;
    }
    const values = await renameForm.validateFields();
    setSaving(true);
    try {
      await beneficiaryService.renameBeneficiary(renameTarget.id, values.nickname.trim());
      message.success('Recipient renamed');
      setRenameTarget(undefined);
      load();
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to rename this recipient.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (beneficiary: Beneficiary) => {
    try {
      await beneficiaryService.removeBeneficiary(beneficiary.id);
      message.success('Recipient removed');
      load();
    } catch (error) {
      message.error(getErrorMessage(error, 'Unable to remove this recipient.'));
    }
  };

  return (
    <Card
      title="Saved Recipients"
      size="small"
      style={{ marginTop: 20 }}
      extra={(
        <Button size="small" icon={<PlusOutlined />} onClick={() => setAddOpen(true)}>
          Add
        </Button>
      )}
      styles={{ body: { padding: beneficiaries.length === 0 ? 16 : 0 } }}
    >
      <Spin spinning={loading}>
        {beneficiaries.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="No saved recipients yet"
          />
        ) : (
          <List
            dataSource={beneficiaries}
            renderItem={(beneficiary) => {
              const disabled = !beneficiary.canReceive;
              return (
                <List.Item
                  style={{
                    padding: '10px 16px',
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    opacity: disabled ? 0.45 : 1,
                  }}
                  onClick={() => {
                    if (!disabled) {
                      onSelect(beneficiary.accountNumber);
                    }
                  }}
                  actions={[
                    <Button
                      key="rename"
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={(event) => {
                        event.stopPropagation();
                        renameForm.setFieldsValue({ nickname: beneficiary.nickname });
                        setRenameTarget(beneficiary);
                      }}
                    />,
                    <Popconfirm
                      key="delete"
                      title="Remove this recipient?"
                      onConfirm={() => handleDelete(beneficiary)}
                      onPopupClick={(event) => event.stopPropagation()}
                      okText="Remove"
                      cancelText="Cancel"
                    >
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        onClick={(event) => event.stopPropagation()}
                      />
                    </Popconfirm>,
                  ]}
                >
                  <List.Item.Meta
                    avatar={<UserOutlined style={{ fontSize: 18, color: '#667eea' }} />}
                    title={(
                      <span>
                        <Text strong>{beneficiary.nickname}</Text>
                        {disabled && (
                          <Tooltip title="This account can't receive transfers right now">
                            <Tag color="default" style={{ marginLeft: 8 }}>Unavailable</Tag>
                          </Tooltip>
                        )}
                      </span>
                    )}
                    description={(
                      <Text type="secondary" style={{ fontSize: 12, fontFamily: 'monospace' }}>
                        {formatAccountNumber(beneficiary.accountNumber)}
                        {beneficiary.holderName && ` · ${beneficiary.holderName}`}
                      </Text>
                    )}
                  />
                </List.Item>
              );
            }}
          />
        )}
      </Spin>

      {/* ADD RECIPIENT */}
      <Modal
        title="Add Recipient"
        open={addOpen}
        onOk={handleAdd}
        onCancel={() => setAddOpen(false)}
        confirmLoading={saving}
        okText="Save"
        maskClosable={false}
        destroyOnClose
      >
        <Form form={addForm} layout="vertical" requiredMark={false}>
          <Form.Item
            name="accountNumber"
            label="Account number"
            rules={[{ required: true, message: 'Please enter the account number.' }]}
          >
            <Input placeholder="Recipient account number" autoFocus />
          </Form.Item>
          <Form.Item
            name="nickname"
            label="Nickname"
            rules={[
              { required: true, message: 'Please enter a nickname.' },
              { max: 80, message: 'Maximum 80 characters' },
            ]}
          >
            <Input placeholder="e.g. Mom, Rent, Bestie" maxLength={80} />
          </Form.Item>
        </Form>
      </Modal>

      {/* RENAME RECIPIENT */}
      <Modal
        title="Rename Recipient"
        open={renameTarget !== undefined}
        onOk={handleRename}
        onCancel={() => setRenameTarget(undefined)}
        confirmLoading={saving}
        okText="Save"
        maskClosable={false}
        destroyOnClose
      >
        <Form form={renameForm} layout="vertical" requiredMark={false}>
          <Form.Item
            name="nickname"
            label="Nickname"
            rules={[
              { required: true, message: 'Please enter a nickname.' },
              { max: 80, message: 'Maximum 80 characters' },
            ]}
          >
            <Input maxLength={80} autoFocus />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};
