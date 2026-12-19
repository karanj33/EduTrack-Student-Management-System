import api from './api';

export const examinationService = {
  list: async (params = {}) => {
    const { data } = await api.get('/examinations', { params });
    return data;
  },
  get: async (id) => {
    const { data } = await api.get(`/examinations/${id}`);
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/examinations', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/examinations/${id}`, payload);
    return data;
  },
  remove: async (id) => {
    const { data } = await api.delete(`/examinations/${id}`);
    return data;
  },
  publish: async (id, status) => {
    const { data } = await api.patch(`/examinations/${id}/publish`, { status });
    return data;
  },
};
