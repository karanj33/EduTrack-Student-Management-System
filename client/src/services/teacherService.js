import api from './api';

export const teacherService = {
  list: async () => {
    const { data } = await api.get('/teachers');
    return data;
  },
  create: async (payload) => {
    const { data } = await api.post('/teachers', payload);
    return data;
  },
};
