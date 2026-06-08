import React, { useState, useEffect } from 'react';
import { Table, Space, Tag, Select, DatePicker, Button, Drawer, Descriptions, Badge } from 'antd';
import { ReloadOutlined, EyeOutlined } from '@ant-design/icons';
import { getAuditLogs, getAuditLog } from '@/api/audit';
import { useAuthStore } from '@/store/auth';

const { RangePicker } = DatePicker;

const AuditLogPage: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [operationType, setOperationType] = useState<string>('');
  const [targetType, setTargetType] = useState<string>('');
  const [detailVisible, setDetailVisible] = useState(false);
  const [detailData, setDetailData] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, [page, pageSize, operationType, targetType]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await getAuditLogs({
        page,
        pageSize,
        operationType: operationType || undefined,
        targetType: targetType || undefined,
      });
      setData(res?.list || []);
      setTotal(res?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const res: any = await getAuditLog(id);
      setDetailData(res);
      setDetailVisible(true);
    } catch (e) {
      console.error(e);
    }
  };

  const getOperationTypeTag = (type: string) => {
    const colorMap: any = {
      create: 'green',
      update: 'blue',
      delete: 'red',
      enable: 'green',
      disable: 'orange',
      approve: 'green',
      reject: 'red',
      submit: 'blue',
      cancel: 'warning',
    };
    const color = colorMap[type] || 'default';
    return <Tag color={color}>{type}</Tag>;
  };

  const columns = [
    {
      title: '操作人',
      dataIndex: 'operatorName',
      key: 'operatorName',
      width: 120,
    },
    {
      title: '操作类型',
      dataIndex: 'operationType',
      key: 'operationType',
      width: 100,
      render: getOperationTypeTag,
    },
    {
      title: '目标类型',
      dataIndex: 'targetType',
      key: 'targetType',
      width: 120,
    },
    {
      title: '目标ID',
      dataIndex: 'targetId',
      key: 'targetId',
      ellipsis: true,
    },
    {
      title: 'IP',
      dataIndex: 'ip',
      key: 'ip',
      width: 120,
    },
    {
      title: '操作时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (v: string) => new Date(v).toLocaleString(),
    },
    {
      title: '操作',
      key: 'actions',
      width: 80,
      render: (_: any, record: any) => (
        <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewDetail(record.id)}>
          详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Select
            placeholder="全部操作类型"
            style={{ width: 150 }}
            allowClear
            onChange={setOperationType}
            options={[
              { value: 'create', label: '创建' },
              { value: 'update', label: '更新' },
              { value: 'delete', label: '删除' },
              { value: 'approve', label: '审批通过' },
              { value: 'reject', label: '审批拒绝' },
              { value: 'submit', label: '提交申请' },
              { value: 'enable', label: '启用' },
              { value: 'disable', label: '停用' },
            ]}
          />
          <Select
            placeholder="全部目标类型"
            style={{ width: 150 }}
            allowClear
            onChange={setTargetType}
            options={[
              { value: 'tenant', label: '租户' },
              { value: 'user', label: '用户' },
              { value: 'role', label: '角色' },
              { value: 'department', label: '部门' },
              { value: 'approval_flow', label: '审批流' },
              { value: 'approval_instance', label: '审批实例' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
        {user?.isSuperAdmin && <Badge status="success" text="全局视图" />}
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

      <Drawer
        title="审计日志详情"
        width={600}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
      >
        {detailData && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="操作人">{detailData.operatorName}</Descriptions.Item>
            <Descriptions.Item label="操作人ID">{detailData.operatorId}</Descriptions.Item>
            <Descriptions.Item label="操作类型">{detailData.operationType}</Descriptions.Item>
            <Descriptions.Item label="目标类型">{detailData.targetType}</Descriptions.Item>
            <Descriptions.Item label="目标ID">{detailData.targetId}</Descriptions.Item>
            <Descriptions.Item label="IP">{detailData.ip || '-'}</Descriptions.Item>
            <Descriptions.Item label="UserAgent">{detailData.userAgent || '-'}</Descriptions.Item>
            <Descriptions.Item label="操作时间">{new Date(detailData.createdAt).toLocaleString()}</Descriptions.Item>
            <Descriptions.Item label="操作前数据">
              <pre style={{ maxHeight: 200, overflow: 'auto', background: '#f5f5f5', padding: 8, borderRadius: 4 }}>
                {detailData.beforeData ? JSON.stringify(detailData.beforeData, null, 2) : '-'}
              </pre>
            </Descriptions.Item>
            <Descriptions.Item label="操作后数据">
              <pre style={{ maxHeight: 200, overflow: 'auto', background: '#f5f5f5', padding: 8, borderRadius: 4 }}>
                {detailData.afterData ? JSON.stringify(detailData.afterData, null, 2) : '-'}
              </pre>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Drawer>
    </div>
  );
};

export default AuditLogPage;
