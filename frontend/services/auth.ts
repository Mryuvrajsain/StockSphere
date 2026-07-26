import { api, setAccessToken } from './api';

export const authApi = {
  login: async (email: string, password: string) => {
    const res = await api.post('/auth/login/', { email, password });
    if (res.data.access) {
      setAccessToken(res.data.access);
    }
    return res.data;
  },

  registerOrg: async (data: {
    organization_name: string;
    owner_email: string;
    password: string;
    first_name?: string;
    last_name?: string;
  }) => {
    const res = await api.post('/auth/register-org/', data);
    if (res.data.access) {
      setAccessToken(res.data.access);
    }
    return res.data;
  },

  logout: async () => {
    try {
      await api.post('/auth/logout/');
    } finally {
      setAccessToken(null);
    }
  },

  getMe: async () => {
    const res = await api.get('/auth/me/');
    return res.data;
  },

  inviteUser: async (email: string, roleId: string, locationIds: string[]) => {
    const res = await api.post('/auth/invite/', { email, role_id: roleId, location_ids: locationIds });
    return res.data;
  },

  acceptInvite: async (data: { token: string; password: string; first_name?: string; last_name?: string }) => {
    const res = await api.post('/auth/accept-invite/', data);
    if (res.data.access) {
      setAccessToken(res.data.access);
    }
    return res.data;
  },
};
