import request from '@/utils/request';

export const getPermissions = (params?: any) => {
  return request.get('/permissions', { params });
};

export const getAllPermissions = () => {
  return request.get('/permissions/all');
};

export const syncDefaultPermissions = () => {
  return request.post('/permissions/sync-default');
};
