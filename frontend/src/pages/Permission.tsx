import React, { useState, useEffect } from 'react';
import { Table, Button, Space, message, Tag, Modal, Form, Input, Select } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined, CheckCircleOutlined, StopOutlined } from '@ant-design/icons';
import { getApprovalFlows, createApprovalFlow, updateApprovalFlow, deleteApprovalFlow, enableApprovalFlow, disableApprovalFlow } from '@/api/approval';

const PermissionPage: React.FC = () => {
  return <div>权限列表页面</div>;
};

export default PermissionPage;
