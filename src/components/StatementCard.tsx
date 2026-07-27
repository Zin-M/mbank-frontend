import React, { useState } from 'react';
import { Button, DatePicker, Space, Typography, message } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import { reportService } from '../services/reportService';
import { getErrorMessage } from '../services/apiResponseUtils';
import { mb } from '../theme/customer';

const { RangePicker } = DatePicker;
const { Text } = Typography;

type DateRange = [Dayjs | null, Dayjs | null] | null;

/**
 * Customer-facing account e-statement download (GET /reports/statement).
 * The range is optional — the backend defaults to the last 30 days.
 */
export const StatementCard: React.FC = () => {
  const [range, setRange] = useState<DateRange>(null);
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    setDownloading(true);
    try {
      await reportService.statement.downloadCsv({
        from: range?.[0] ? range[0].startOf('day').toISOString() : undefined,
        to: range?.[1] ? range[1].endOf('day').toISOString() : undefined,
      });
      message.success('Statement downloaded');
    } catch (error) {
      message.error(getErrorMessage(error, 'Statement download failed, please try again.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mb-card">
      <div className="mb-card-title" style={{ marginBottom: 6 }}>
        Account statement
      </div>
      <Text style={{ fontSize: 13, color: mb.muted }}>
        Download an e-statement with opening/closing balances and running totals. Defaults to the
        last 30 days.
      </Text>
      <Space wrap style={{ marginTop: 16 }}>
        <RangePicker value={range} onChange={setRange} />
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          onClick={download}
          loading={downloading}
          style={{
            height: 40,
            borderRadius: 12,
            fontWeight: 600,
            border: 'none',
            background: mb.gradient,
            boxShadow: mb.ctaShadow,
          }}
        >
          Download CSV
        </Button>
      </Space>
    </div>
  );
};
