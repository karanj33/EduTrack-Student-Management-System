import api from './api';

export const dashboardService = {
  teacher: async () => {
    const { data } = await api.get('/dashboard/teacher');
    return data;
  },
  student: async () => {
    const { data } = await api.get('/dashboard/student');
    return data;
  },
};
