import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, message } from 'antd';
import { ReloadOutlined, CheckOutlined, CloseOutlined, EyeOutlined } from '@ant-design/icons';
import { getMyTodo, approveInstance, rejectInstance } from '@/api/approval';
import { useNavigate } from 'react-router-dom';

const MyTodo: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    loadData();
  }, [page, pageSize]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await getMyTodo({ page, pageSize });
      setData(res?.list || []);
      setTotal(res?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await approveInstance(id, '同意');
      message.success('审批通过');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const handleReject = async (id: string) => {
    const comment = prompt('请输入拒绝原因：');
    if (!comment) {
      message.warning('请填写拒绝原因');
      return;
    }
    try {
      await rejectInstance(id, comment);
      message.success('已拒绝');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const columns = [
    {
      title: '申请标题',
      dataIndex: 'title',
      key: 'title',
      render: (title: string, record: any) => (
        <a onClick={() => navigate(`/approval/${record.id}`)}>{title}</a>
      ),
    },
    {
      title: '审批流',
      dataIndex: ['flow', 'name'],
      key: 'flowName',
    },
    {
      title: '申请人',
      dataIndex: ['creator', 'name'],
      key: 'creator',
    },
    {
      title: '当前节点',
      dataIndex: 'currentNodeOrder',
      key: 'currentNode',
      render: (order: number) => `第 ${order} 节点`,
    },
    {
      title: '提交时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (v: string) => new Date(v).toLocaleString(),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => navigate(`/approval/${record.id}`)}>
            查看
          </Button>
          <Button
            type="link"
            icon={<CheckOutlined />}
            style={{ color: '#52c41a' }}
            onClick={() => handleApprove(record.id)}
          >
            通过
          </Button>
          <Button
            type="link"
            danger
            icon={<CloseOutlined />}
            onClick={() => handleReject(record.id)}
          >
            拒绝
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <h3>待我审批 ({total})</h3>
        <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          current: page,
          pageSize,
          total,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />
    </div>
  );
};

export default MyTodo;
