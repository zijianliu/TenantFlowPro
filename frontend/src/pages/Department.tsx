import React, { useState, useEffect } from 'react';
import { Tree, Button, Modal, Form, Input, Select, Space, message, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { getDepartments, createDepartment, updateDepartment, deleteDepartment } from '@/api/department';
import { getUsers } from '@/api/user';

const DepartmentPage: React.FC = () => {
  const [departments, setDepartments] = useState<any[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [parentId, setParentId] = useState<string | null>(null);
  const [form] = Form.useForm();
  const [expandedKeys, setExpandedKeys] = useState<any[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [managers, setManagers] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<any>(null);

  useEffect(() => {
    loadData();
    loadManagers();
  }, []);

  const loadData = async () => {
    try {
      const res: any = await getDepartments();
      setDepartments(res || []);
      const keys = getAllKeys(res || []);
      setExpandedKeys(keys);
    } catch (e) {
      console.error(e);
    }
  };

  const loadManagers = async () => {
    try {
      const res: any = await getUsers({ pageSize: 100 });
      setManagers(res?.list || []);
    } catch (e) {
      console.error(e);
    }
  };

  const getAllKeys = (nodes: any[]): string[] => {
    return nodes.flatMap(node => [node.id, ...getAllKeys(node.children || [])]);
  };

  const flattenDepts = (nodes: any[], parentName = ''): any[] => {
    return nodes.flatMap(node => {
      const fullName = parentName ? `${parentName} / ${node.name}` : node.name;
      return [{ ...node, fullName }, ...flattenDepts(node.children || [], fullName)];
    });
  };

  const handleAdd = (pId?: string) => {
    setEditingItem(null);
    setParentId(pId || null);
    form.resetFields();
    form.setFieldsValue({ parentId: pId || null });
    setModalVisible(true);
  };

  const handleEdit = (record: any) => {
    setEditingItem(record);
    form.setFieldsValue({
      name: record.name,
      parentId: record.parentId,
      managerId: record.managerId,
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDepartment(id);
      message.success('删除成功');
      loadData();
      setSelectedDept(null);
    } catch (e: any) {
      message.error(e.response?.data?.message || '删除失败');
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingItem) {
        await updateDepartment(editingItem.id, values);
        message.success('更新成功');
      } else {
        await createDepartment(values);
        message.success('创建成功');
      }
      setModalVisible(false);
      loadData();
    } catch (e: any) {
      message.error(e.response?.data?.message || '操作失败');
    }
  };

  const handleSelect = (selectedKeys: any[], info: any) => {
    if (selectedKeys.length > 0) {
      const key = selectedKeys[0];
      setSelectedKey(key);
      const flatList = flattenDepts(departments);
      const dept = flatList.find(d => d.id === key);
      setSelectedDept(dept);
    }
  };

  const renderTreeNodes = (nodes: any[]) => {
    return nodes.map(node => (
      <Tree.TreeNode key={node.id} title={node.name}>
        {node.children?.length > 0 && renderTreeNodes(node.children)}
      </Tree.TreeNode>
    ));
  };

  const flatDepts = flattenDepts(departments);

  return (
    <div style={{ display: 'flex', gap: 24 }}>
      <div style={{ width: 280, background: '#fafafa', padding: 16, borderRadius: 8 }}>
        <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ fontWeight: 500 }}>组织架构</span>
          <Button type="text" icon={<ReloadOutlined />} onClick={loadData} />
        </div>
        <Tree
          showLine
          expandedKeys={expandedKeys}
          selectedKeys={selectedKey ? [selectedKey] : []}
          onExpand={(keys) => setExpandedKeys(keys as string[])}
          onSelect={handleSelect}
        >
          {renderTreeNodes(departments)}
        </Tree>
        <div style={{ marginTop: 12 }}>
          <Button type="primary" icon={<PlusOutlined />} block onClick={() => handleAdd()}>
            新增根部门
          </Button>
        </div>
      </div>

      <div style={{ flex: 1 }}>
        {selectedDept ? (
          <div>
            <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
              <h3>{selectedDept.fullName}</h3>
              <Space>
                <Button icon={<PlusOutlined />} onClick={() => handleAdd(selectedDept.id)}>
                  新增子部门
                </Button>
                <Button icon={<EditOutlined />} onClick={() => handleEdit(selectedDept)}>
                  编辑
                </Button>
                <Popconfirm title="确定要删除吗？" onConfirm={() => handleDelete(selectedDept.id)}>
                  <Button danger icon={<DeleteOutlined />}>删除</Button>
                </Popconfirm>
              </Space>
            </div>
            <div>
              <p><strong>部门名称：</strong>{selectedDept.name}</p>
              <p><strong>部门主管：</strong>{selectedDept.manager?.name || '-'}</p>
              <p><strong>人员数量：</strong>{selectedDept._count?.userDepartments || 0} 人</p>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: 50, color: '#999' }}>
            请选择左侧部门查看详情
          </div>
        )}
      </div>

      <Modal
        title={editingItem ? '编辑部门' : '新建部门'}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        destroyOnClose
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="部门名称"
            rules={[{ required: true, message: '请输入部门名称' }]}
          >
            <Input placeholder="请输入部门名称" />
          </Form.Item>
          <Form.Item name="parentId" label="上级部门">
            <Select placeholder="请选择上级部门" allowClear>
              {flatDepts.filter(d => d.id !== editingItem?.id).map(d => (
                <Select.Option key={d.id} value={d.id}>{d.fullName}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="managerId" label="部门主管">
            <Select placeholder="请选择部门主管" allowClear showSearch optionFilterProp="children">
              {managers.map(m => (
                <Select.Option key={m.id} value={m.id}>{m.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default DepartmentPage;
