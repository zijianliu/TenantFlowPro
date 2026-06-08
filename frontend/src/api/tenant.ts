import request from '@/utils/request';

export const getTenants = (params?: any) => {
  return request.get('/tenants', { params });
};

export const getTenant = (id: string) => {
  return request.get(`/tenants/${id}`);
};

export const createTenant = (data: any) => {
  return request.post('/tenants', data);
};

export const updateTenant = (id: string, data: any) => {
  return request.put(`/tenants/${id}`, data);
};

export const deleteTenant = (id: string) => {
  return request.delete(`/tenants/${id}`);
};
