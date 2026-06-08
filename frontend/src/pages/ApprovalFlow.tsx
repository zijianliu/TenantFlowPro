import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, message, Popconfirm, Tag, List } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, CheckCircleOutlined, StopOutlined, PlusCircleOutlined, MinusCircleOutlined } from '@ant-design/icons';
import { getApprovalFlows, createApprovalFlow, updateApprovalFlow, deleteApprovalFlow, enableApprovalFlow, disableApprovalFlow, getApprovalFlow } from '@/api/approval';
import { getRoles } from '@/api/role';
import { getUsers } from '@/api/user';
import { getDepartments } from '@/api/department';

const ApprovalFlowPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [form] = Form.useForm();
  const [roles, setRoles] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  useEffect(() => {
    loadData();
    loadRoles();
    loadUsers();
    loadDepartments();
  }, [page, pageSize]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await getApprovalFlows({ page, pageSize });
      setData(res?.list || []);
      setTotal(res?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadRoles = async () => {
    try {
      const res: any = await getRoles({ pageSize: 100 });
      setRoles(res?.list || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadUsers = async () => {
    try {
      const res: any = await getUsers({ pageSize: 100 });
      setUsers(res?.list || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadDepartments = async () => {
    try {
      const res: any = await getDepartments();
      const flatten = (arr: any[]): any[] => {
        return arr.flatMap(item => [item, ...flatten(item.children || [])]);
      };
      setDepartments(flatten(res || []));
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = () => {
    setEditingItem(null);
    form.resetFields();
    form.setFieldsValue({ nodes: [{ name: '', approverType: 'role' }] });
    setModalVisible(true);
  };

  const handleEdit = async (record: any) => {
    const flow: any = await getApprovalFlow(record.id);
    setEditingItem(flow);
    form.setFieldsValue({
      name: flow.name,
      code: flow.code,
      description: flow.description,
      nodes: flow.nodes || [],
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteApprovalFlow(id);
      message.success('删除成功');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '删除失败');
    }
  };

  const handleEnable = async (id: string) => {
    try {
      await enableApprovalFlow(id);
      message.success('启用成功');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const handleDisable = async (id: string) => {
    try {
      await disableApprovalFlow(id);
      message.success('停用成功');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingItem) {
        await updateApprovalFlow(editingItem.id, values);
        message.success('更新成功');
      } else {
        await createApprovalFlow(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const approverTypeOptions = [
    { value: 'role', label: '指定角色' },
    { value: 'user', label: '指定人员' },
    { value: 'department_manager', label: '部门主管' },
    { value: 'applicant_department_manager', label: '申请人部门主管' },
  ];

  const columns = [
    {
      title: '审批流名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '编码',
      dataIndex: 'code',
      key: 'code',
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: 80,
    },
    {
      title: '节点数',
      dataIndex: 'nodes',
      key: 'nodeCount',
      render: (nodes: any[]) => nodes?.length || 0,
      width: 80,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const statusMap: any = {
          draft: { color: 'default', text: '草稿' },
          active: { color: 'green', text: '已启用' },
          inactive: { color: 'warning', text: '已停用' },
        };
        const s = statusMap[status] || { color: 'default', text: status };
        return <Tag color={s.color}>{s.text}</Tag>;
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (v: string) => new Date(v).toLocaleString(),
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: any, record: any) => (
        <Space>
          {record.status !== 'active' && (
            <Button type="link" icon={<CheckCircleOutlined />} onClick={() => handleEnable(record.id)}>
              启用
            </Button>
          )}
          {record.status === 'active' && (
            <Button type="link" icon={<StopOutlined />} onClick={() => handleDisable(record.id)}>
              停用
            </Button>
          )}
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)} disabled={record.status === 'active'}>
            编辑
          </Button>
          <Popconfirm title="确定要删除吗？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建审批流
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
        expandable={{
          expandedRowRender: (record: any) => (
            <div>
              <h4>审批节点</h4>
              <List
                size="small"
                dataSource={record.nodes || []}
                renderItem={(node: any, index: number) => (
                  <List.Item>
                    <span style={{ marginRight: 12 }}>{index + 1}.</span>
                    <span style={{ marginRight: 12 }}>{node.name}</span>
                    <Tag>
                      {approverTypeOptions.find(o => o.value === node.approverType)?.label}
                    </Tag>
                  </List.Item>
                )}
              />
            </div>
          ),
        }}
      />

      <Modal
        title={editingItem ? '编辑审批流' : '新建审批流'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        destroyOnClose
        width={700}
        okText="保存"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="审批流名称"
            rules={[{ required: true, message: '请输入审批流名称' }]}
          >
            <Input placeholder="请输入审批流名称" />
          </Form.Item>
          <Form.Item
            name="code"
            label="审批流编码"
            rules={[{ required: true, message: '请输入审批流编码' }]}
          >
            <Input placeholder="请输入审批流编码" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea placeholder="请输入描述" rows={2} />
          </Form.Item>

          <Form.Item label="审批节点">
            <Form.List name="nodes">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name, ...restField }, index) => (
                    <div
                      key={key}
                      style={{
                        display: 'flex',
                        gap: 8,
                        marginBottom: 8,
                        padding: 12,
                        background: '#fafafa',
                        borderRadius: 4,
                      }}
                    >
                      <span style={{ lineHeight: '32px', width: 24 }}>{index + 1}.</span>
                      <Form.Item
                        {...restField}
                        name={[name, 'name']}
                        rules={[{ required: true, message: '请输入节点名称' }]}
                        style={{ flex: 1, marginBottom: 0 }}
                      >
                        <Input placeholder="节点名称" />
                      </Form.Item>
                      <Form.Item
                        {...restField}
                        name={[name, 'approverType']}
                        rules={[{ required: true, message: '请选择审批类型' }]}
                        style={{ width: 160, marginBottom: 0 }}
                      >
                        <Select placeholder="审批类型" options={approverTypeOptions} />
                      </Form.Item>
                      <Form.Item
                        shouldUpdate={(prevValues, curValues) => 
                          prevValues.nodes?.[name]?.approverType !== curValues.nodes?.[name]?.approverType
                        }
                        noStyle
                      >
                        {({ getFieldValue }) => {
                          const approverType = getFieldValue('nodes')?.[name]?.approverType;
                          if (approverType === 'role') {
                            return (
                              <Form.Item
                                {...restField}
                                name={[name, 'approverRoleId']}
                                rules={[{ required: true, message: '请选择角色' }]}
                                style={{ width: 160, marginBottom: 0 }}
                              >
                                <Select placeholder="选择角色">
                                  {roles.map(r => (
                                    <Select.Option key={r.id} value={r.id}>{r.name}</Select.Option>
                                  ))}
                                </Select>
                              </Form.Item>
                            );
                          }
                          if (approverType === 'user') {
                            return (
                              <Form.Item
                                {...restField}
                                name={[name, 'approverUserId']}
                                rules={[{ required: true, message: '请选择人员' }]}
                                style={{ width: 160, marginBottom: 0 }}
                              >
                                <Select placeholder="选择人员" showSearch optionFilterProp="children">
                                  {users.map(u => (
                                    <Select.Option key={u.id} value={u.id}>{u.name}</Select.Option>
                                  ))}
                                </Select>
                              </Form.Item>
                            );
                          }
                          if (approverType === 'department_manager') {
                            return (
                              <Form.Item
                                {...restField}
                                name={[name, 'departmentId']}
                                rules={[{ required: true, message: '请选择部门' }]}
                                style={{ width: 160, marginBottom: 0 }}
                              >
                                <Select placeholder="选择部门" showSearch optionFilterProp="children">
                                  {departments.map(d => (
                                    <Select.Option key={d.id} value={d.id}>{d.name}</Select.Option>
                                  ))}
                                </Select>
                              </Form.Item>
                            );
                          }
                          return null;
                        }}
                      </Form.Item>
                      <MinusCircleOutlined
                        style={{ color: '#ff4d4f', cursor: 'pointer', lineHeight: '32px', fontSize: 18 }}
                        onClick={() => remove(name)}
                      />
                    </div>
                  ))}
                  <Form.Item>
                    <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />}>
                      添加节点
                    </Button>
                  </Form.Item>
                </>
              )}
            </Form.List>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default ApprovalFlowPage;
