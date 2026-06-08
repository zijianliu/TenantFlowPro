import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Layout } from 'antd';
import MainLayout from './components/MainLayout';
import LoginPage from './pages/Login';
import DashboardPage from './pages/Dashboard';
import TenantPage from './pages/Tenant';
import UserPage from './pages/User';
import DepartmentPage from './pages/Department';
import RolePage from './pages/Role';
import PermissionPage from './pages/Permission';
import ApprovalFlowPage from './pages/ApprovalFlow';
import MyApplications from './pages/MyApplications';
import MyTodo from './pages/MyTodo';
import ApprovalDetail from './pages/ApprovalDetail';
import AuditLogPage from './pages/AuditLog';
import { useAuthStore } from './store/auth';

const { Content } = Layout;

const PrivateRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = useAuthStore((state) => state.token);
  const location = useLocation();

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  const token = useAuthStore((state) => state.token);

  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
    }
  }, [token]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <MainLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="tenants" element={<TenantPage />} />
        <Route path="users" element={<UserPage />} />
        <Route path="departments" element={<DepartmentPage />} />
        <Route path="roles" element={<RolePage />} />
        <Route path="permissions" element={<PermissionPage />} />
        <Route path="approval-flows" element={<ApprovalFlowPage />} />
        <Route path="my-applications" element={<MyApplications />} />
        <Route path="my-todo" element={<MyTodo />} />
        <Route path="approval/:id" element={<ApprovalDetail />} />
        <Route path="audit-logs" element={<AuditLogPage />} />
      </Route>
    </Routes>
  );
};

export default App;
