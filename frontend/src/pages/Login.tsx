import React, { useState } from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined, AppstoreOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { login } from '@/api/auth';
import { useAuthStore } from '@/store/auth';
import { getUserPermissions } from '@/api/user';

const LoginPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { setToken, setUser, setPermissions } = useAuthStore();

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const res: any = await login(values);
      setToken(res.accessToken);
      setUser(res.user);
      localStorage.setItem('tenantId', res.user.tenantId);
      
      try {
        const perms: any = await getUserPermissions(res.user.id);
        setPermissions(perms);
      } catch (e) {
        console.error('Failed to load permissions', e);
      }

      message.success('登录成功');
      const from = (location.state as any)?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    } catch (error: any) {
      message.error(error.response?.data?.message || '登录失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <Card className="login-card">
        <div className="login-title">
          <AppstoreOutlined style={{ color: '#1890ff', marginRight: 8 }} />
          TenantFlowPro
        </div>
        <Form
          name="login"
          initialValues={{ remember: true }}
          onFinish={onFinish}
          size="large"
        >
          <Form.Item
            name="tenantId"
            rules={[{ required: false, message: '请输入租户ID' }]}
          >
            <Input prefix={<AppstoreOutlined />} placeholder="租户ID (选填)" />
          </Form.Item>
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>
          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              登 录
            </Button>
          </Form.Item>
        </Form>
        <div style={{ textAlign: 'center', color: '#999', fontSize: 12 }}>
          测试账号: superadmin / 123456 (超级管理员)
        </div>
      </Card>
    </div>
  );
};

export default LoginPage;
