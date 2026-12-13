import axios from 'axios';
import { API_URL } from '../utils/constants.js';
import { beginAction, endAction, failAction } from '../features/actionProgress/actionProgressStore.js';

// The access token is held in memory only. It is restored on page load by
// exchanging the httpOnly refresh cookie, never persisted to localStorage where
// any XSS could read it.
let accessToken = null;
let onUnauth = null;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export const getAccessToken = () => accessToken;
export const setOnUnauth = (fn) => { onUnauth = fn; };

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  // Track mutating requests that opt in with an actionLabel (create/edit/delete/upload).
  // `actionSilent` lets background changes (e.g. drag/drop status) stay silent.
  if (config.actionLabel && !config.actionSilent && !config._actionTracked) {
    config._actionTracked = true;
    beginAction(config.actionLabel);
  }
  return config;
});

let refreshing = null;
api.interceptors.response.use(
  (res) => {
    if (res.config?._actionTracked) endAction(res.config);
    return res;
  },
  async (error) => {
    const original = error.config;
    const status = error?.response?.status;
    const url = original?.url || '';
    if (status === 401 && !original._retry && !url.includes('/auth/login') && !url.includes('/auth/refresh')) {
      original._retry = true;
      try {
        refreshing = refreshing || api.post('/auth/refresh');
        const { data } = await refreshing;
        refreshing = null;
        const newToken = data?.data?.accessToken;
        if (newToken) {
          setAccessToken(newToken);
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        }
      } catch (e) {
        refreshing = null;
        setAccessToken(null);
        if (onUnauth) onUnauth();
      }
    }
    if (original?._actionTracked) {
      failAction(original, error?.response?.data?.message || error.message);
    }
    return Promise.reject(error);
  }
);

// Exchange the refresh cookie for a fresh access token on app startup.
export const bootstrapSession = async () => {
  try {
    const { data } = await api.post('/auth/refresh');
    const token = data?.data?.accessToken;
    if (!token) return false;
    setAccessToken(token);
    return true;
  } catch {
    setAccessToken(null);
    return false;
  }
};
