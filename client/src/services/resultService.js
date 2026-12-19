import api from './api';

export const resultService = {
  list: async (params = {}) => {
    const { data } = await api.get('/results', { params });
    return data;
  },
  get: async (id) => {
    const { data } = await api.get(`/results/${id}`);
    return data;
  },
  bulkSave: async (payload) => {
    const { data } = await api.post('/results/bulk', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/results/${id}`, payload);
    return data;
  },
};
