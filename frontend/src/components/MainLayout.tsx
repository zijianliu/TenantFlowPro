import React, { useState, useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Space, Badge } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  UserOutlined,
  SettingOutlined,
  FileTextOutlined,
  CheckSquareOutlined,
  HistoryOutlined,
  LogoutOutlined,
  AppstoreOutlined,
  BellOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth';
import { getMyTodo } from '@/api/approval';

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const [collapsed, setCollapsed] = useState(false);
  const [todoCount, setTodoCount] = useState(0);

  useEffect(() => {
    if (user && !user.isSuperAdmin) {
      loadTodoCount();
    }
  }, [user]);

  const loadTodoCount = async () => {
    try {
      const res: any = await getMyTodo({ pageSize: 1 });
      setTodoCount(res.total || 0);
    } catch (e) {
      console.error(e);
    }
  };

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表盘',
    },
    ...(user?.isSuperAdmin
      ? [
          {
            key: '/tenants',
            icon: <AppstoreOutlined />,
            label: '租户管理',
          },
        ]
      : []),
    {
      key: '/users',
      icon: <TeamOutlined />,
      label: '用户管理',
    },
    {
      key: '/departments',
      icon: <SettingOutlined />,
      label: '部门管理',
    },
    {
      key: '/roles',
      icon: <UserOutlined />,
      label: '角色权限',
    },
    {
      key: '/approval-flows',
      icon: <FileTextOutlined />,
      label: '审批流配置',
    },
    {
      key: '/my-applications',
      icon: <FileTextOutlined />,
      label: '我的申请',
    },
    {
      key: '/my-todo',
      icon: (
        <Badge count={todoCount} size="small">
          <CheckSquareOutlined />
        </Badge>
      ),
      label: '待我审批',
    },
    ...(user?.isSuperAdmin || true
      ? [
          {
            key: '/audit-logs',
            icon: <HistoryOutlined />,
            label: '审计日志',
          },
        ]
      : []),
  ];

  const handleLogout = () => {
    logout();
    localStorage.clear();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed}>
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: collapsed ? 12 : 18,
            fontWeight: 'bold',
            background: 'rgba(255, 255, 255, 0.1)',
          }}
        >
          {collapsed ? 'TFP' : 'TenantFlowPro'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            boxShadow: '0 1px 4px rgba(0, 21, 41, 0.08)',
          }}
        >
          <div style={{ fontSize: 16, fontWeight: 500 }}>
            多租户 SaaS 权限与审批流系统
          </div>
          <Space>
            <Badge count={todoCount} size="small">
              <BellOutlined style={{ fontSize: 20, cursor: 'pointer' }} onClick={() => navigate('/my-todo')} />
            </Badge>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} />
                <span>{user?.name || '用户'}</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content
          style={{
            margin: '24px',
            padding: 24,
            background: '#fff',
            borderRadius: 8,
            minHeight: 'calc(100vh - 64px - 48px)',
          }}
        >
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;
