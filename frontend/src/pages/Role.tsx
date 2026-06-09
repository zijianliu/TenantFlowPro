import React, { useState, useEffect } from 'react';
import { Table, Button, Modal, Form, Input, Space, message, Popconfirm, Tag, Tree } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, SettingOutlined } from '@ant-design/icons';
import { getRoles, createRole, updateRole, deleteRole } from '@/api/role';
import { getAllPermissions, syncDefaultPermissions } from '@/api/permission';

const RolePage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalVisible, setModalVisible] = useState(false);
  const [permissionModalVisible, setPermissionModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [form] = Form.useForm();
  const [permissions, setPermissions] = useState<any[]>([]);
  const [checkedPerms, setCheckedPerms] = useState<string[]>([]);
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    loadData();
    loadPermissions();
  }, [page, pageSize, keyword]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res: any = await getRoles({ page, pageSize, keyword });
      setData(res?.list || []);
      setTotal(res?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadPermissions = async () => {
    try {
      const res: any = await getAllPermissions();
      setPermissions(res || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreate = () => {
    setEditingItem(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingItem(record);
    form.setFieldsValue({
      name: record.name,
      description: record.description,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRole(id);
      message.success('删除成功');
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingItem) {
        await updateRole(editingItem.id, values);
        message.success('更新成功');
      } else {
        await createRole(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const handlePermissionConfig = (record: any) => {
    setEditingItem(record);
    const permIds = record.rolePermissions?.map((rp: any) => rp.permissionId) || [];
    setCheckedPerms(permIds);
    setPermissionModalVisible(true);
  };

  const handlePermissionSubmit = async () => {
    try {
      await updateRole(editingItem.id, { permissionIds: checkedPerms });
      message.success('权限配置成功');
      setPermissionModalVisible(false);
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const handleSyncPermissions = async () => {
    try {
      await syncDefaultPermissions();
      message.success('权限同步成功');
      loadPermissions();
    } catch (e: any) {
      message.error(e.response?.data?.message || '同步失败');
    }
  };

  const groupByModule = (perms: any[]) => {
    const groups: any = {};
    perms.forEach(p => {
      if (!groups[p.module]) {
        groups[p.module] = [];
      }
      groups[p.module].push(p);
    });
    return Object.entries(groups).map(([title, children]: [string, any]) => ({
      title,
      key: title,
      children: children.map((p: any) => ({
        title: p.name,
        key: p.id,
      })),
    }));
  };

  const columns = [
    {
      title: '角色名称',
      dataIndex: 'name',
      key: 'name',
      render: (name: string, record: any) => (
        <Space>
          {name}
          {record.isSystem && <Tag color="blue">系统角色</Tag>}
        </Space>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '权限数量',
      dataIndex: 'rolePermissions',
      key: 'permissionCount',
      render: (perms: any[]) => perms?.length || 0,
    },
    {
      title: '用户数',
      dataIndex: '_count',
      key: 'userCount',
      render: (count: any) => count?.userRoles || 0,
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
          <Button type="link" icon={<SettingOutlined />} onClick={() => handlePermissionConfig(record)}>
            权限配置
          </Button>
          <Button type="link" icon={<EditOutlined />} onClick={() => handleEdit(record)} disabled={record.isSystem}>
            编辑
          </Button>
          <Popconfirm title="确定要删除吗？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />} disabled={record.isSystem}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const treeData = groupByModule(permissions);
  const allPermissionIds = permissions.map((p: any) => p.id);

  const onCheck = (checkedKeys: any) => {
    const keys = Array.isArray(checkedKeys) ? checkedKeys : checkedKeys.checked || [];
    const leafKeys = keys.filter((k: string) => allPermissionIds.includes(k));
    setCheckedPerms(leafKeys);
  };

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Space>
          <Input.Search
            placeholder="搜索角色名称"
            style={{ width: 200 }}
            allowClear
            onSearch={setKeyword}
          />
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
          <Button onClick={handleSyncPermissions}>同步默认权限</Button>
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
          新建角色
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
        title={editingItem ? '编辑角色' : '新建角色'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="角色名称"
            rules={[{ required: true, message: '请输入角色名称' }]}
          >
            <Input placeholder="请输入角色名称" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea placeholder="请输入描述" rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="权限配置"
        open={permissionModalVisible}
        onOk={handlePermissionSubmit}
        onCancel={() => setPermissionModalVisible(false)}
        width={600}
        okText="保存"
      >
        <div style={{ maxHeight: 400, overflow: 'auto' }}>
          <Tree
            checkable
            defaultExpandAll
            checkedKeys={checkedPerms}
            onCheck={onCheck}
            treeData={treeData}
          />
        </div>
      </Modal>
    </div>
  );
};

export default RolePage;
