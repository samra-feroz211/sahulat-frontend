import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((c) => {
  const t = localStorage.getItem('token');
  if (t) c.headers.Authorization = `Bearer ${t}`;
  return c;
});

api.interceptors.response.use(
  (r) => r,
  (e) => {
    if (e.response && e.response.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    e.message = (e.response && e.response.data && e.response.data.message) || e.message;
    return Promise.reject(e);
  }
);

export const money = (n) => `Rs ${Number(n || 0).toLocaleString()}`;
export const dt = (d) => (d ? new Date(d).toLocaleString() : '-');
export default api;
