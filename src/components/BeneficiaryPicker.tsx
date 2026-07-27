import { useCallback, useEffect, useState } from 'react';
import { Button, Empty, Form, Input, Modal, Popconfirm, Spin, Tooltip, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { beneficiaryService } from '../services/beneficiaryService';
import type { Beneficiary } from '../services/beneficiaryService';
import { getErrorMessage } from '../services/apiResponseUtils';
import { mb } from '../theme/customer';

// Groups the account number into blocks of four, card-number style.
const formatAccountNumber = (value: string): string =>
  value.replace(/(.{4})/g, '$1 ').trim();

const initialOf = (nickname: string): string => nickname.trim().charAt(0).toUpperCase() || '?';

interface BeneficiaryPickerProps {
  // Called with the beneficiary's account number when a row is clicked.
  onSelect: (accountNumber: string) => void;
  /** Account number currently in the transfer form — highlights its row. */
  selected?: string;
}

/**
 * Saved-recipients pick-list for the transfer form (design 4b). Selecting a row
 * fills the recipient account number; rows whose target can't receive right now
 * (canReceive === false) are greyed out and not selectable.
 */
export const BeneficiaryPicker: React.FC<BeneficiaryPickerProps> = ({ onSelect, selected }) => {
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
    <div className="mb-card" style={{ height: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 12,
        }}
      >
        <span className="mb-card-title">Saved recipients</span>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          style={{
            border: 'none',
            background: 'none',
            padding: 0,
            font: 'inherit',
            fontSize: 12,
            fontWeight: 600,
            color: mb.brand,
            cursor: 'pointer',
          }}
        >
          <PlusOutlined /> Add
        </button>
      </div>

      <Spin spinning={loading}>
        {beneficiaries.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No saved recipients yet" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {beneficiaries.map((beneficiary) => {
              const disabled = !beneficiary.canReceive;
              const isSelected = selected === beneficiary.accountNumber;

              return (
                <div
                  key={beneficiary.id}
                  onClick={() => !disabled && onSelect(beneficiary.accountNumber)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 10,
                    borderRadius: 12,
                    background: isSelected ? mb.canvas : undefined,
                    opacity: disabled ? 0.5 : 1,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                  }}
                >
                  <span
                    className="mb-tile"
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      fontSize: 14,
                      fontWeight: 600,
                      background: isSelected ? mb.gradient : mb.brandBg,
                      color: isSelected ? '#fff' : mb.brand,
                    }}
                  >
                    {initialOf(beneficiary.nickname)}
                  </span>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: mb.ink,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span
                        style={{
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {beneficiary.nickname}
                      </span>
                      {disabled && (
                        <Tooltip title="This account can't receive transfers right now">
                          <span
                            style={{
                              fontSize: 10,
                              background: '#f0f1f6',
                              color: mb.muted,
                              padding: '1px 7px',
                              borderRadius: 10,
                              flexShrink: 0,
                            }}
                          >
                            Unavailable
                          </span>
                        </Tooltip>
                      )}
                    </div>
                    {/* The holder name goes in the tooltip rather than the line
                        — the row is narrow and the number must stay readable. */}
                    <div
                      title={beneficiary.holderName}
                      style={{
                        fontSize: 12,
                        fontFamily: 'monospace',
                        color: mb.muted,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {formatAccountNumber(beneficiary.accountNumber)}
                    </div>
                  </div>

                  <Button
                    type="text"
                    size="small"
                    icon={<EditOutlined />}
                    aria-label={`Rename ${beneficiary.nickname}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      renameForm.setFieldsValue({ nickname: beneficiary.nickname });
                      setRenameTarget(beneficiary);
                    }}
                  />
                  <Popconfirm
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
                      aria-label={`Remove ${beneficiary.nickname}`}
                      onClick={(event) => event.stopPropagation()}
                    />
                  </Popconfirm>
                </div>
              );
            })}
          </div>
        )}
      </Spin>

      {/* ADD RECIPIENT */}
      <Modal
        title="Add Recipient"
        rootClassName="mb-portal"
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
        rootClassName="mb-portal"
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
    </div>
  );
};
