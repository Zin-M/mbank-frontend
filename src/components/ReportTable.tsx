import React from 'react';
import { Descriptions, Empty, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';

const { Text } = Typography;

/**
 * Renders an arbitrary report JSON payload without knowing its exact shape.
 * Report response bodies are underspecified in Swagger and differ per report
 * (flat lists, summaries with nested breakdowns), so this infers columns from
 * the data: top-level scalars become a key/value block and any array of objects
 * becomes an auto-columned table.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// snake/camel/kebab keys -> "Title Case" column titles.
const humanize = (key: string): string =>
  key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();

const looksLikeDate = (value: string): boolean => /^\d{4}-\d{2}-\d{2}(T|\s)/.test(value);

const renderCell = (value: unknown): React.ReactNode => {
  if (value === null || value === undefined || value === '') {
    return <Text type="secondary">—</Text>;
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'string') {
    return looksLikeDate(value) ? new Date(value).toLocaleString() : value;
  }
  if (typeof value === 'number') {
    return value.toLocaleString();
  }
  // Nested object/array — show compact JSON so nothing is silently dropped.
  return <Text code style={{ fontSize: 12 }}>{JSON.stringify(value)}</Text>;
};

const columnsFromRows = (rows: Record<string, unknown>[]): ColumnsType<Record<string, unknown>> => {
  const keys: string[] = [];
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!keys.includes(key)) {
        keys.push(key);
      }
    }
  }

  return keys.map((key) => ({
    title: humanize(key),
    dataIndex: key,
    key,
    render: (value: unknown) => renderCell(value),
  }));
};

const AutoTable: React.FC<{ rows: unknown[] }> = ({ rows }) => {
  const objectRows = rows.filter(isRecord);

  // A plain array of scalars (e.g. string[]) — render as a single column.
  if (objectRows.length === 0) {
    return (
      <Table
        size="small"
        rowKey={(_, index) => String(index)}
        pagination={rows.length > 20 ? { pageSize: 20 } : false}
        columns={[{ title: 'Value', dataIndex: 'value', render: (v: unknown) => renderCell(v) }]}
        dataSource={rows.map((value) => ({ value }))}
        scroll={{ x: 'max-content' }}
      />
    );
  }

  return (
    <Table<Record<string, unknown>>
      size="small"
      rowKey={(_, index) => String(index)}
      pagination={objectRows.length > 20 ? { pageSize: 20, showSizeChanger: true } : false}
      columns={columnsFromRows(objectRows)}
      dataSource={objectRows}
      scroll={{ x: 'max-content' }}
    />
  );
};

export const ReportTable: React.FC<{ data: unknown }> = ({ data }) => {
  if (data === null || data === undefined) {
    return <Empty description="No data" image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  }

  // Top-level array → single table.
  if (Array.isArray(data)) {
    if (data.length === 0) {
      return <Empty description="No records for this range" image={Empty.PRESENTED_IMAGE_SIMPLE} />;
    }
    return <AutoTable rows={data} />;
  }

  if (isRecord(data)) {
    const scalarEntries: [string, unknown][] = [];
    const arrayEntries: [string, unknown[]][] = [];

    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value)) {
        arrayEntries.push([key, value]);
      } else if (isRecord(value)) {
        // Flatten one level of nested summary objects into scalar rows.
        for (const [nestedKey, nestedValue] of Object.entries(value)) {
          scalarEntries.push([`${humanize(key)} · ${humanize(nestedKey)}`, nestedValue]);
        }
      } else {
        scalarEntries.push([key, value]);
      }
    }

    return (
      <div>
        {scalarEntries.length > 0 && (
          <Descriptions
            size="small"
            bordered
            column={{ xs: 1, sm: 2, md: 2, lg: 3 }}
            style={{ marginBottom: arrayEntries.length > 0 ? 24 : 0 }}
          >
            {scalarEntries.map(([key, value]) => (
              <Descriptions.Item key={key} label={humanize(key)}>
                {renderCell(value)}
              </Descriptions.Item>
            ))}
          </Descriptions>
        )}

        {arrayEntries.map(([key, value]) => (
          <div key={key} style={{ marginBottom: 24 }}>
            <Text strong style={{ display: 'block', marginBottom: 8 }}>
              {humanize(key)} ({value.length})
            </Text>
            {value.length > 0 ? (
              <AutoTable rows={value} />
            ) : (
              <Empty description="None" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </div>
        ))}

        {scalarEntries.length === 0 && arrayEntries.length === 0 && (
          <Empty description="No data" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </div>
    );
  }

  return <Text>{String(data)}</Text>;
};
