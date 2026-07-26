import { api } from './api';

export const inventoryApi = {
  getProducts: async (params?: any) => {
    const res = await api.get('/catalog/products/', { params });
    return res.data;
  },

  createProduct: async (data: any) => {
    const res = await api.post('/catalog/products/', data);
    return res.data;
  },

  getCategories: async () => {
    const res = await api.get('/catalog/categories/');
    return res.data;
  },

  createCategory: async (data: any) => {
    const res = await api.post('/catalog/categories/', data);
    return res.data;
  },

  getStockItems: async (params?: any) => {
    const res = await api.get('/inventory/stock-items/', { params });
    return res.data;
  },

  getLedger: async (params?: any) => {
    const res = await api.get('/inventory/ledger/', { params });
    return res.data;
  },

  initialLoadStock: async (data: { product_variant_id: string; location_id: string; quantity: number }) => {
    const res = await api.post('/inventory/stock-items/initial-load/', data);
    return res.data;
  },

  getPartners: async (params?: any) => {
    const res = await api.get('/partners/', { params });
    return res.data;
  },

  createPartner: async (data: any) => {
    const res = await api.post('/partners/', data);
    return res.data;
  },

  getTransfers: async (params?: any) => {
    const res = await api.get('/inventory-ops/transfers/', { params });
    return res.data;
  },

  createTransfer: async (data: any) => {
    const res = await api.post('/inventory-ops/transfers/', data);
    return res.data;
  },

  transitionTransfer: async (id: string, status: string) => {
    const res = await api.post(`/inventory-ops/transfers/${id}/transition/`, { status });
    return res.data;
  },

  getAdjustments: async (params?: any) => {
    const res = await api.get('/inventory-ops/adjustments/', { params });
    return res.data;
  },

  createAdjustment: async (data: any) => {
    const res = await api.post('/inventory-ops/adjustments/', data);
    return res.data;
  },

  transitionAdjustment: async (id: string, status: string) => {
    const res = await api.post(`/inventory-ops/adjustments/${id}/transition/`, { status });
    return res.data;
  },
};
