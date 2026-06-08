import request from '@/utils/request';

export const login = (data: { username: string; password: string; tenantId?: string }) => {
  return request.post('/auth/login', data);
};

export const getProfile = () => {
  return request.get('/auth/profile');
};
