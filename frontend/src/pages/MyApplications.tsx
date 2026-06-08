import React, { useState, useEffect } from 'react';
import { Table, Button, Space, Tag, Modal, message, Input, Select } from 'antd';
import { ReloadOutlined, PlusOutlined, EyeOutlined } from '@ant-design/icons';
import { getMyApplications, submitApplication } from '@/api/approval';
import { getApprovalFlows } from '@/api/approval';
import { useNavigate } from 'react-router-dom';

const MyApplications: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [status, setStatus] = useState<string>('');
  const [submitModalVisible, setSubmitModalVisible] = useState(false);
  const [flows, setFlows] = useState<any[]>([]);

  useEffect(() => {
    loadData();
    loadFlows();
  }, [page, pageSize, status]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await getMyApplications({ page, pageSize, status });
      setData(res?.list || []);
      setTotal(res?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadFlows = async () => {
    try {
      const res: any = await getApprovalFlows({ status: 'active', pageSize: 100 });
      setFlows(res?.list || []);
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

  const handleSubmit = async (values: any) => {
    try {
      await submitApplication({
        flowCode: values.flowCode,
        title: values.title,
        businessType: 'test',
        businessId: `biz_${Date.now()}`,
      });
      message.success('提交成功');
      setSubmitModalVisible(false);
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '提交失败');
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
      title: '当前节点',
      dataIndex: 'currentNodeOrder',
      key: 'currentNode',
      render: (order: number, record: any) => {
        if (record.status === 'approved') return '已完成';
        if (record.status === 'rejected') return '已拒绝';
        if (record.status === 'cancelled') return '已撤回';
        return `第 ${order} 节点`;
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: getStatusTag,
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
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Select
            placeholder="全部状态"
            style={{ width: 150 }}
            allowClear
            onChange={setStatus}
            options={[
              { value: 'approving', label: '审批中' },
              { value: 'approved', label: '已通过' },
              { value: 'rejected', label: '已拒绝' },
              { value: 'cancelled', label: '已撤回' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setSubmitModalVisible(true)}>
          提交申请
        </Button>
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

      <Modal
        title="提交申请"
        open={submitModalVisible}
        onCancel={() => setSubmitModalVisible(false)}
        onOk={() => {
          const form = document.getElementById('submit-form') as any;
          if (form) form.dispatchEvent(new Event('submit'));
        }}
        okText="提交"
      >
        <form
          id="submit-form"
          onSubmit={(e) => {
            e.preventDefault();
            const formData = new FormData(e.target as any);
            const values: any = {};
            formData.forEach((value, key) => { values[key] = value; });
            handleSubmit(values);
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 8 }}>审批流</label>
            <select name="flowCode" style={{ width: '100%', height: 32, padding: '0 12px' }} required>
              <option value="">请选择审批流</option>
              {flows.map(f => (
                <option key={f.code} value={f.code}>{f.name}</option>
              ))}
            </select>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', marginBottom: 8 }}>申请标题</label>
            <input
              name="title"
              type="text"
              placeholder="请输入申请标题"
              style={{ width: '100%', height: 32, padding: '0 12px', border: '1px solid #d9d9d9', borderRadius: 4 }}
              required
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MyApplications;
