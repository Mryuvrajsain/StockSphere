import axios from 'axios';

const formatBaseUrl = (rawUrl?: string): string => {
  if (!rawUrl) return 'http://localhost:8000/api/v1';
  let url = rawUrl.trim().replace(/^["']|["']$/g, '');
  if (!url) return 'http://localhost:8000/api/v1';
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }
  url = url.replace(/\/+$/, '');
  if (!url.endsWith('/api/v1')) {
    url = `${url}/api/v1`;
  }
  return url;
};

const API_URL = formatBaseUrl(process.env.NEXT_PUBLIC_API_URL);

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Send httpOnly refresh cookie
  timeout: 30000, // 30s timeout for Render free tier cold-starts
  headers: {
    'Content-Type': 'application/json',
  },
});

let accessToken: string | null = null;
let activeOrganizationId: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};

export const getAccessToken = () => accessToken;

export const setActiveOrgHeader = (orgId: string | null) => {
  activeOrganizationId = orgId;
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  if (activeOrganizationId) {
    config.headers['X-Organization-Id'] = activeOrganizationId;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry && !originalRequest.url?.includes('/auth/login')) {
      originalRequest._retry = true;
      try {
        const refreshRes = await axios.post(`${API_URL}/auth/refresh/`, {}, { withCredentials: true });
        const newAccess = refreshRes.data.access;
        setAccessToken(newAccess);
        originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        return api(originalRequest);
      } catch (refreshErr) {
        setAccessToken(null);
        if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshErr);
      }
    }
    return Promise.reject(error);
  }
);
