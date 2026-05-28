import axios from 'axios';

const request = axios.create({
  baseURL: '/api',
  timeout: 10000
});

request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API请求失败:', error);
    return Promise.reject(error);
  }
);

export const getWaterStatus = () => {
  return request.get('/v1/water/status');
};

export const getLeakingMeters = () => {
  return request.get('/v1/water/leaking');
};

export const getUnprocessedNotices = () => {
  return request.get('/v1/water/notices');
};

export const closeValve = (meterNo, handler = 'admin') => {
  return request.post(`/v1/water/meters/${meterNo}/close-valve`, { handler });
};
