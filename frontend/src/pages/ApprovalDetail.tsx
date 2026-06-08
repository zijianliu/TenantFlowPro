import React, { useState, useEffect } from 'react';
import { Card, Button, Space, Tag, Timeline, List, message, Modal, Input } from 'antd';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  ArrowLeftOutlined,
  RollbackOutlined,
  CheckOutlined,
  CloseOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import { getApprovalInstance, approveInstance, rejectInstance, cancelInstance } from '@/api/approval';
import { useAuthStore } from '@/store/auth';

const ApprovalDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [instance, setInstance] = useState<any>(null);
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectComment, setRejectComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await getApprovalInstance(id!);
      setInstance(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getStatusInfo = (status: string) => {
    const statusMap: any = {
      pending: { color: 'default', text: '待提交', icon: <ClockCircleOutlined /> },
      approving: { color: 'processing', text: '审批中', icon: <ClockCircleOutlined /> },
      approved: { color: 'success', text: '已通过', icon: <CheckCircleOutlined /> },
      rejected: { color: 'error', text: '已拒绝', icon: <CloseCircleOutlined /> },
      cancelled: { color: 'warning', text: '已撤回', icon: <RollbackOutlined /> },
    };
    return statusMap[status] || { color: 'default', text: status, icon: null };
  };

  const getNodeStatusInfo = (status: string) => {
    const statusMap: any = {
      pending: { color: '#d9d9d9', text: '待审批' },
      approving: { color: '#1890ff', text: '审批中' },
      approved: { color: '#52c41a', text: '已通过' },
      rejected: { color: '#ff4d4f', text: '已拒绝' },
    };
    return statusMap[status] || { color: '#d9d9d9', text: status };
  };

  const getNodeApproverText = (node: any) => {
    const typeMap: any = {
      user: '指定人员',
      role: '指定角色',
      department_manager: '部门主管',
      applicant_department_manager: '申请人部门主管',
    };
    return typeMap[node.approverType] || node.approverType;
  };

  const handleApprove = async () => {
    setActionLoading(true);
    try {
      await approveInstance(id!, '同意');
      message.success('审批通过');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectComment.trim()) {
      message.warning('请填写拒绝原因');
      return;
    }
    setActionLoading(true);
    try {
      await rejectInstance(id!, rejectComment);
      message.success('已拒绝');
      setRejectModalVisible(false);
      setRejectComment('');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancel = async () => {
    Modal.confirm({
      title: '确认撤回',
      content: '确定要撤回这个申请吗？',
      onOk: async () => {
        try {
          await cancelInstance(id!);
          message.success('撤回成功');
          loadData();
        } catch (e: any) {
          message.error(e.response?.data?.message || '操作失败');
        }
      },
    });
  };

  const isMyTodo = () => {
    if (!instance) return false;
    if (instance.status !== 'approving') return false;
    return true;
  };

  const isMyApplication = () => {
    return instance?.creatorId === user?.id;
  };

  const statusInfo = getStatusInfo(instance?.status);

  if (loading && !instance) {
    return <div style={{ textAlign: 'center', padding: 50 }}>加载中...</div>;
  }

  if (!instance) {
    return <div style={{ textAlign: 'center', padding: 50 }}>审批实例不存在</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
          返回
        </Button>
      </div>

      <Card
        title={
          <Space>
            <span>{instance.title}</span>
            <Tag color={statusInfo.color} icon={statusInfo.icon}>
              {statusInfo.text}
            </Tag>
          </Space>
        }
        extra={
          <Space>
            {isMyTodo() && (
              <>
                <Button
                  type="primary"
                  icon={<CheckOutlined />}
                  onClick={handleApprove}
                  loading={actionLoading}
                >
                  通过
                </Button>
                <Button
                  danger
                  icon={<CloseOutlined />}
                  onClick={() => setRejectModalVisible(true)}
                  loading={actionLoading}
                >
                  拒绝
                </Button>
              </>
            )}
            {isMyApplication() && instance.status === 'approving' && (
              <Button icon={<RollbackOutlined />} onClick={handleCancel}>
                撤回申请
              </Button>
            )}
          </Space>
        }
      >
        <div style={{ marginBottom: 24 }}>
          <p style={{ marginBottom: 8 }}>
            <strong>审批流：</strong>
            {instance.flow?.name}
          </p>
          <p style={{ marginBottom: 8 }}>
            <strong>申请人：</strong>
            {instance.creator?.name} ({instance.creator?.username})
          </p>
          <p style={{ marginBottom: 8 }}>
            <strong>提交时间：</strong>
            {new Date(instance.createdAt).toLocaleString()}
          </p>
          <p style={{ marginBottom: 8 }}>
            <strong>业务类型：</strong>
            {instance.businessType}
          </p>
        </div>

        <h3 style={{ marginBottom: 16 }}>审批进度</h3>
        <Timeline
          items={instance.nodeSnapshots?.map((node: any, index: number) => {
            const nodeStatus = getNodeStatusInfo(node.status);
            const records = instance.records?.filter(
              (r: any) => r.nodeSnapshotId === node.id,
            );
            return {
              color: node.status === 'approved' ? 'green' : node.status === 'rejected' ? 'red' : node.status === 'approving' ? 'blue' : 'gray',
              children: (
                <div>
                  <Space>
                    <strong>{node.name}</strong>
                    <Tag color={nodeStatus.color}>{nodeStatus.text}</Tag>
                    <span style={{ color: '#999', fontSize: 12 }}>
                      {getNodeApproverText(node)}
                    </span>
                  </Space>
                  {records && records.length > 0 && (
                    <List
                      size="small"
                      style={{ marginTop: 8, background: '#fafafa', padding: 8, borderRadius: 4 }}
                      dataSource={records}
                      renderItem={(record: any) => (
                        <List.Item>
                          <List.Item.Meta
                            avatar={null}
                            title={
                              <Space>
                                <span>{record.approver?.name}</span>
                                <Tag color={record.action === 'approve' ? 'green' : 'red'}>
                                  {record.action === 'approve' ? '通过' : record.action === 'reject' ? '拒绝' : record.action}
                                </Tag>
                                <span style={{ color: '#999', fontSize: 12 }}>
                                  {new Date(record.createdAt).toLocaleString()}
                                </span>
                              </Space>
                            }
                            description={record.comment || '-'}
                          />
                        </List.Item>
                      )}
                    />
                  )}
                </div>
              ),
            };
          })}
        />

        <div style={{ marginTop: 32 }}>
          <h3 style={{ marginBottom: 16 }}>审批日志</h3>
          <List
            bordered
            dataSource={instance.records || []}
            renderItem={(record: any) => (
              <List.Item>
                <List.Item.Meta
                  title={
                    <Space>
                      <span>{record.approver?.name}</span>
                      <Tag color={record.action === 'approve' ? 'green' : record.action === 'reject' ? 'red' : 'default'}>
                        {record.action === 'approve' ? '通过' : record.action === 'reject' ? '拒绝' : record.action === 'cancel' ? '撤回' : record.action}
                      </Tag>
                    </Space>
                  }
                  description={
                    <div>
                      <div>{new Date(record.createdAt).toLocaleString()}</div>
                      {record.comment && <div style={{ marginTop: 4 }}>意见：{record.comment}</div>}
                    </div>
                  }
                />
              </List.Item>
            )}
          />
          {(instance.records?.length || 0) === 0 && (
            <div style={{ textAlign: 'center', color: '#999', padding: 20 }}>暂无审批记录</div>
          )}
        </div>
      </Card>

      <Modal
        title="拒绝申请"
        open={rejectModalVisible}
        onOk={handleReject}
        onCancel={() => setRejectModalVisible(false)}
        okText="确认拒绝"
        okButtonProps={{ danger: true, loading: actionLoading }}
      >
        <p>请填写拒绝原因：</p>
        <Input.TextArea
          value={rejectComment}
          onChange={(e) => setRejectComment(e.target.value)}
          rows={4}
          placeholder="请输入拒绝原因"
        />
      </Modal>
    </div>
  );
};

export default ApprovalDetail;
