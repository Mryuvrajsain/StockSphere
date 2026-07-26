import { api } from './api';

export const rmaApi = {
  getRMAs: async (params?: any) => {
    const res = await api.get('/rma/', { params });
    return res.data;
  },

  createRMA: async (data: any) => {
    const res = await api.post('/rma/', data);
    return res.data;
  },

  transitionRMA: async (id: string, data: { status: string; resolution?: string; restock_condition?: string }) => {
    const res = await api.post(`/rma/${id}/transition/`, data);
    return res.data;
  },
};
