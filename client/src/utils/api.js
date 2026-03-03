import axios from 'axios';

const api = axios.create({
  baseURL: '',
  withCredentials: false,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('proofguard_token');
  if (token) {
    // eslint-disable-next-line no-param-reassign
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

