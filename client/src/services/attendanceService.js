import api from './api';

export const attendanceService = {
  students: async (params) => {
    const { data } = await api.get('/attendance/students', { params });
    return data;
  },
  list: async (params = {}) => {
    const { data } = await api.get('/attendance', { params });
    return data;
  },
  history: async (params = {}) => {
    const { data } = await api.get('/attendance/history', { params });
    return data;
  },
  report: async (params = {}) => {
    const { data } = await api.get('/attendance/report', { params });
    return data;
  },
  bulkSave: async (payload) => {
    const { data } = await api.post('/attendance/bulk', payload);
    return data;
  },
  update: async (id, payload) => {
    const { data } = await api.put(`/attendance/${id}`, payload);
    return data;
  },
};
