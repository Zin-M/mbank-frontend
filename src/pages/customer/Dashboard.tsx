
import { Card, Typography, Descriptions } from 'antd';

const { Title } = Typography;

export const CustomerDashboard: React.FC = () => {
  return (
    <div>
      <Title level={2}>Welcome back, Customer!</Title>
      <Card title="Account Overview" bordered={false} style={{ width: '100%', marginTop: 24 }}>
        <Descriptions bordered>
          <Descriptions.Item label="Account Type">Checking</Descriptions.Item>
          <Descriptions.Item label="Status">Active</Descriptions.Item>
          <Descriptions.Item label="Available Balance" span={2}>$5,200.00</Descriptions.Item>
          <Descriptions.Item label="Recent Activity">
            Transfer to Savings - $500.00 <br />
            Direct Deposit - $3,000.00
          </Descriptions.Item>
        </Descriptions>
      </Card>
    </div>
  );
};
