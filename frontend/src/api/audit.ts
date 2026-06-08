import request from '@/utils/request';

export const getAuditLogs = (params?: any) => {
  return request.get('/audit-logs', { params });
};

export const getAuditLog = (id: string) => {
  return request.get(`/audit-logs/${id}`);
};
