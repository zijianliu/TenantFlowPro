import request from '@/utils/request';

export const getDepartments = () => {
  return request.get('/departments');
};

export const getDepartment = (id: string) => {
  return request.get(`/departments/${id}`);
};

export const createDepartment = (data: any) => {
  return request.post('/departments', data);
};

export const updateDepartment = (id: string, data: any) => {
  return request.put(`/departments/${id}`, data);
};

export const deleteDepartment = (id: string) => {
  return request.delete(`/departments/${id}`);
};

export const getDepartmentUsers = (id: string) => {
  return request.get(`/departments/${id}/users`);
};
