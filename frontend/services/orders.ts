import { api } from './api';

export const ordersApi = {
  getOrders: async (params?: any) => {
    const res = await api.get('/orders/', { params });
    return res.data;
  },

  createOrder: async (data: any) => {
    const res = await api.post('/orders/', data);
    return res.data;
  },

  transitionOrder: async (id: string, status: string, lineUpdates?: any) => {
    const res = await api.post(`/orders/${id}/transition/`, { status, line_updates: lineUpdates });
    return res.data;
  },
};
