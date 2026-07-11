import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Form, Input, InputNumber, message, Skeleton, Switch, Typography } from 'antd';
import type { InputNumberProps } from 'antd';
import { ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import { systemSettingsService } from '../../services/systemSettingsService';
import type { SettingValue, SystemSettings as SystemSettingsValue } from '../../services/systemSettingsService';
import { useAppStore } from '../../store/useAppStore';

const { Title, Text } = Typography;

const superAdminRoles = new Set(['Admin', 'Super_Admin', 'SuperAdmin', 'SUPER_ADMIN']);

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

const formatLabel = (key: string) => (
  key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
);

const normalizeSubmittedSettings = (
  values: Record<string, unknown>,
  currentSettings: SystemSettingsValue,
): SystemSettingsValue => (
  Object.entries(currentSettings).reduce<SystemSettingsValue>((settings, [key, currentValue]) => {
    const value = values[key];

    if (typeof currentValue === 'number') {
      settings[key] = typeof value === 'number' ? value : Number(value);
      return settings;
    }

    if (typeof currentValue === 'boolean') {
      settings[key] = Boolean(value);
      return settings;
    }

    settings[key] = value === undefined || value === null ? null : String(value);
    return settings;
  }, {})
);

// Currency amounts: $ prefix, non-negative, thousands separators.
const currencyNumberProps: InputNumberProps = {
  min: 0,
  prefix: '$',
  style: { width: '100%' },
  formatter: (value) =>
    value === undefined || value === null ? '' : `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ','),
  parser: (value) => (value ? Number(value.replace(/[$,\s]/g, '')) : 0),
};

interface SettingFieldMeta {
  // Inline description shown under the field.
  help?: string;
  numberProps?: InputNumberProps;
}

// Per-key hints for known settings; unknown keys fall back to generic inputs.
const settingFieldMeta: Record<string, SettingFieldMeta> = {
  highValueAlertThreshold: {
    help: 'Transactions at or above this amount raise a High-Value Transaction security alert.',
    numberProps: currencyNumberProps,
  },
  defaultDailyAmountLimit: {
    help: 'Maximum total amount a customer can transact per day.',
    numberProps: currencyNumberProps,
  },
  maxAmountPerTransaction: {
    help: 'Maximum amount allowed in a single transaction.',
    numberProps: currencyNumberProps,
  },
  defaultDailyCountLimit: {
    help: 'Maximum number of transactions a customer can make per day.',
    numberProps: { min: 1, precision: 0, style: { width: '100%' } },
  },
};

const renderSettingInput = (key: string, value: SettingValue) => {
  if (typeof value === 'boolean') {
    return <Switch />;
  }

  if (typeof value === 'number') {
    return <InputNumber style={{ width: '100%' }} {...(settingFieldMeta[key]?.numberProps ?? {})} />;
  }

  return <Input />;
};

export const SystemSettings: React.FC = () => {
  const [form] = Form.useForm();
  const { managerInfo } = useAppStore();
  const [settings, setSettings] = useState<SystemSettingsValue>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const isSuperAdmin = Boolean(managerInfo?.role && superAdminRoles.has(managerInfo.role));
  const settingEntries = useMemo(() => Object.entries(settings), [settings]);

  const loadSettings = useCallback(async () => {
    if (!isSuperAdmin) {
      return;
    }

    setLoading(true);

    try {
      const data = await systemSettingsService.getSettings();
      setSettings(data);
      form.setFieldsValue(data);
    } catch (error) {
      message.error(getErrorMessage(error, 'Failed to load system settings.'));
    } finally {
      setLoading(false);
    }
  }, [form, isSuperAdmin]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSettings();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadSettings]);

  const handleSave = async (values: Record<string, unknown>) => {
    setSaving(true);

    try {
      const payload = normalizeSubmittedSettings(values, settings);
      const updatedSettings = await systemSettingsService.saveSettings(payload);
      const nextSettings = Object.keys(updatedSettings).length > 0 ? updatedSettings : payload;

      setSettings(nextSettings);
      form.setFieldsValue(nextSettings);
      message.success('System settings saved successfully');
    } catch (error) {
      message.error(getErrorMessage(error, 'Saving system settings failed, please try again.'));
    } finally {
      setSaving(false);
    }
  };

  if (!isSuperAdmin) {
    return (
      <Alert
        type="error"
        showIcon
        message="Access Denied"
        description="Only super admins can view and update system settings."
      />
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center', marginBottom: 24 }}>
        <div>
          <Title level={2} style={{ marginBottom: 4 }}>System Settings</Title>
          <Text type="secondary">Configure global MBank behavior for all users.</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={loadSettings} loading={loading}>
          Refresh
        </Button>
      </div>

      <Card bordered={false}>
        <Skeleton active loading={loading}>
          {settingEntries.length === 0 ? (
            <Alert
              type="info"
              showIcon
              message="No settings found"
              description="The settings API returned no editable values."
            />
          ) : (
            <Form
              form={form}
              layout="vertical"
              initialValues={settings}
              onFinish={handleSave}
            >
              {settingEntries.map(([key, value]) => (
                <Form.Item
                  key={key}
                  name={key}
                  label={formatLabel(key)}
                  valuePropName={typeof value === 'boolean' ? 'checked' : 'value'}
                  extra={settingFieldMeta[key]?.help}
                >
                  {renderSettingInput(key, value)}
                </Form.Item>
              ))}

              <Form.Item style={{ marginBottom: 0 }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  icon={<SaveOutlined />}
                  loading={saving}
                >
                  Save Settings
                </Button>
              </Form.Item>
            </Form>
          )}
        </Skeleton>
      </Card>
    </div>
  );
};
