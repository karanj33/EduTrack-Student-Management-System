import api from './api';

export const noticeService = {
  list: async (params = {}) => {
    const { data } = await api.get('/notices', { params });
    return data;
  },
  get: async (id) => {
    const { data } = await api.get(`/notices/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/notices', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/notices/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/notices/${id}`);
    return data;
  },
  publish: async (id, status) => {
    const { data } = await api.patch(`/notices/${id}/publish`, { status });
    return data;
  },
};
