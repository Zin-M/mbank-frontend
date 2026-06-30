
import { Button, Checkbox, Form, Input, Card, Typography } from 'antd';
import { useNavigate } from '@tanstack/react-router';
import { useAppStore } from '../../store/useAppStore';

const { Title } = Typography;

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const { setUserRole } = useAppStore();

  const onFinish = (values: any) => {
    console.log('Success:', values);
    // Dummy authentication logic
    if (values.username === 'manager') {
      setUserRole('manager');
      navigate({ to: '/manager' });
    } else {
      setUserRole('customer');
      navigate({ to: '/customer' });
    }
  };

  return (
    <Card style={{ width: 400, padding: '20px' }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <Title level={2}>MBank</Title>
        <p>Login to your portal</p>
      </div>
      <Form
        name="basic"
        initialValues={{ remember: true }}
        onFinish={onFinish}
        autoComplete="off"
        layout="vertical"
      >
        <Form.Item
          label="Username"
          name="username"
          rules={[{ required: true, message: 'Please input your username!' }]}
        >
          <Input placeholder="Hint: type 'manager' or 'customer'" />
        </Form.Item>

        <Form.Item
          label="Password"
          name="password"
          rules={[{ required: true, message: 'Please input your password!' }]}
        >
          <Input.Password placeholder="Any password works for now" />
        </Form.Item>

        <Form.Item name="remember" valuePropName="checked">
          <Checkbox>Remember me</Checkbox>
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" block>
            Log in
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};
