import { api } from './api';
import axios from 'axios';

const AI_API_URL = process.env.NEXT_PUBLIC_AI_API_URL || 'http://localhost:8001';

export const analyticsApi = {
  getDashboardMetrics: async (orgId?: string) => {
    const res = await api.get('/analytics/dashboard-metrics/', {
      params: orgId ? { organization_id: orgId } : {},
    });
    return res.data;
  },

  getLowStockItems: async () => {
    const res = await api.get('/analytics/low-stock/');
    return res.data;
  },

  getAISuggestions: async (orgId: string, locationId?: string) => {
    const res = await axios.post(`${AI_API_URL}/forecast/reorder-suggestions`, {
      organization_id: orgId,
      location_id: locationId,
    });
    return res.data;
  },
};
