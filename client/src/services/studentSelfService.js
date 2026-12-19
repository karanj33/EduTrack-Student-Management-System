import api from './api';

/** Student self-service endpoints (always scoped to the logged-in student). */
export const studentSelfService = {
  profile: async () => {
    const { data } = await api.get('/student/profile');
    return data;
  },
  attendance: async () => {
    const { data } = await api.get('/student/attendance');
    return data;
  },
  results: async () => {
    const { data } = await api.get('/student/results');
    return data;
  },
  notices: async () => {
    const { data } = await api.get('/student/notices');
    return data;
  },
};
