import api from './axios';

export const getRevenueSummary = async () => {
  const res = await api.get('/revenue/summary');
  return res.data;
};

export const getRevenueYTD = async () => {
  const res = await api.get('/revenue/ytd');
  return res.data;
};

export const getRevenueTrend = async () => {
  const res = await api.get('/revenue/trend');
  return res.data;
};

export const getRevenueByPttype = async () => {
  const res = await api.get('/revenue/pttype');
  return res.data;
};
export const getRevenueByDepartment = async () => {
  const res = await api.get('/revenue/by-department');
  return res.data;
};