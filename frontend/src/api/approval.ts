import request from '@/utils/request';

export const getApprovalFlows = (params?: any) => {
  return request.get('/approval/flows', { params });
};

export const getApprovalFlow = (id: string) => {
  return request.get(`/approval/flows/${id}`);
};

export const createApprovalFlow = (data: any) => {
  return request.post('/approval/flows', data);
};

export const updateApprovalFlow = (id: string, data: any) => {
  return request.put(`/approval/flows/${id}`, data);
};

export const deleteApprovalFlow = (id: string) => {
  return request.delete(`/approval/flows/${id}`);
};

export const enableApprovalFlow = (id: string) => {
  return request.post(`/approval/flows/${id}/enable`);
};

export const disableApprovalFlow = (id: string) => {
  return request.post(`/approval/flows/${id}/disable`);
};

export const submitApplication = (data: any) => {
  return request.post('/approval/instances', data);
};

export const getMyApplications = (params?: any) => {
  return request.get('/approval/instances/my-apply', { params });
};

export const getMyTodo = (params?: any) => {
  return request.get('/approval/instances/my-todo', { params });
};

export const getApprovalInstance = (id: string) => {
  return request.get(`/approval/instances/${id}`);
};

export const approveInstance = (id: string, comment?: string) => {
  return request.post(`/approval/instances/${id}/approve`, { comment });
};

export const rejectInstance = (id: string, comment: string) => {
  return request.post(`/approval/instances/${id}/reject`, { comment });
};

export const cancelInstance = (id: string, comment?: string) => {
  return request.post(`/approval/instances/${id}/cancel`, { comment });
};

export const getApprovalInstances = (params?: any) => {
  return request.get('/approval/instances', { params });
};
