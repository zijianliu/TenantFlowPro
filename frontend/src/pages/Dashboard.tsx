import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, List, Tag } from 'antd';
import {
  TeamOutlined,
  FileTextOutlined,
  CheckSquareOutlined,
  AppstoreOutlined,
} from '@ant-design/icons';
import { getMyApplications, getMyTodo } from '@/api/approval';
import { useAuthStore } from '@/store/auth';
import { useNavigate } from 'react-router-dom';

const DashboardPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    myApply: 0,
    myTodo: 0,
    myApproved: 0,
    myRejected: 0,
  });
  const [recentApplications, setRecentApplications] = useState<any[]>([]);
  const [recentTodo, setRecentTodo] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [applyRes, todoRes]: any = await Promise.all([
        getMyApplications({ pageSize: 5 }),
        getMyTodo({ pageSize: 5 }),
      ]);

      setStats({
        myApply: applyRes?.total || 0,
        myTodo: todoRes?.total || 0,
        myApproved: 0,
        myRejected: 0,
      });

      setRecentApplications(applyRes?.list || []);
      setRecentTodo(todoRes?.list || []);
    } catch (e) {
      console.error(e);
    }
  };

  const getStatusTag = (status: string) => {
    const statusMap: any = {
      pending: { color: 'default', text: '待提交' },
      approving: { color: 'processing', text: '审批中' },
      approved: { color: 'success', text: '已通过' },
      rejected: { color: 'error', text: '已拒绝' },
      cancelled: { color: 'warning', text: '已撤回' },
    };
    const s = statusMap[status] || { color: 'default', text: status };
    return <Tag color={s.color}>{s.text}</Tag>;
  };

  return (
    <div>
      <h2 style={{ marginBottom: 20 }}>欢迎回来，{user?.name}！</h2>
      
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="我的申请"
              value={stats.myApply}
              prefix={<FileTextOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="待我审批"
              value={stats.myTodo}
              prefix={<CheckSquareOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="已通过"
              value={stats.myApproved}
              prefix={<CheckSquareOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="已拒绝"
              value={stats.myRejected}
              prefix={<AppstoreOutlined />}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card title="最近申请" extra={<a onClick={() => navigate('/my-applications')}>查看全部</a>}>
            <List
              dataSource={recentApplications}
              renderItem={(item: any) => (
                <List.Item
                  actions={[getStatusTag(item.status)]}
                  onClick={() => navigate(`/approval/${item.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <List.Item.Meta
                    title={item.title}
                    description={`${item.flow?.name} · ${new Date(item.createdAt).toLocaleString()}`}
                  />
                </List.Item>
              )}
            />
            {recentApplications.length === 0 && (
              <div style={{ textAlign: 'center', color: '#999', padding: 20 }}>暂无数据</div>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="待审批" extra={<a onClick={() => navigate('/my-todo')}>查看全部</a>}>
            <List
              dataSource={recentTodo}
              renderItem={(item: any) => (
                <List.Item
                  actions={[getStatusTag(item.status)]}
                  onClick={() => navigate(`/approval/${item.id}`)}
                  style={{ cursor: 'pointer' }}
                >
                  <List.Item.Meta
                    title={item.title}
                    description={`申请人: ${item.creator?.name} · ${new Date(item.createdAt).toLocaleString()}`}
                  />
                </List.Item>
              )}
            />
            {recentTodo.length === 0 && (
              <div style={{ textAlign: 'center', color: '#999', padding: 20 }}>暂无待审批</div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default DashboardPage;
