import axios from 'axios';

// Session-scoped auth: survives a page refresh in this tab when sessionStorage
// is available, with an in-memory fallback so auth works in sandboxed/preview
// frames too. Never use localStorage for credentials.
const TOKEN_KEY = 'edutrack_token';
const USER_KEY = 'edutrack_user';

let inMemoryToken = null;
let unauthorizedHandler = null;

const readSessionStorage = (key) => {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
};

const writeSessionStorage = (key, value) => {
  if (typeof window === 'undefined') return;
  try {
    if (value === null || value === undefined) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage errors (e.g. restricted preview iframes); in-memory token remains active.
  }
};

const setHeader = (headers, name, value) => {
  if (!headers) return;
  if (typeof headers.set === 'function') {
    if (value) headers.set(name, value);
    else headers.delete(name);
  } else if (value) {
    headers[name] = value;
  } else {
    delete headers[name];
  }
};

const getHeader = (headers, name) => {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  return headers[name] || headers[name.toLowerCase()] || null;
};

const extractBearerToken = (authHeader) => {
  if (!authHeader || typeof authHeader !== 'string') return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  const token = match ? match[1].trim() : null;
  if (!token || token === 'null' || token === 'undefined') return null;
  return token;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

export const getAuthToken = () => {
  if (inMemoryToken) return inMemoryToken;
  const stored = readSessionStorage(TOKEN_KEY);
  if (stored && stored !== 'null' && stored !== 'undefined') {
    inMemoryToken = stored;
    return stored;
  }
  return null;
};

export const setAuthSession = (token, user) => {
  const cleanToken = token && token !== 'null' && token !== 'undefined' ? String(token).trim() : null;
  inMemoryToken = cleanToken;

  if (cleanToken) {
    writeSessionStorage(TOKEN_KEY, cleanToken);
    if (user) writeSessionStorage(USER_KEY, JSON.stringify(user));
    api.defaults.headers.common.Authorization = `Bearer ${cleanToken}`;
  } else {
    writeSessionStorage(TOKEN_KEY, null);
    writeSessionStorage(USER_KEY, null);
    delete api.defaults.headers.common.Authorization;
  }
};

export const clearAuthSession = () => setAuthSession(null);

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
};

// Initialize default header from any existing session-scoped token.
const initialToken = getAuthToken();
if (initialToken) {
  api.defaults.headers.common.Authorization = `Bearer ${initialToken}`;
}

// Attach the current tab's token to every protected request. Login itself has
// no token, which is expected; all subsequent service calls include Bearer.
api.interceptors.request.use((config) => {
  const requestUrl = config.url || '';
  if (requestUrl.includes('/auth/login')) {
    setHeader(config.headers, 'Authorization', null);
    return config;
  }

  const token = getAuthToken();
  setHeader(config.headers, 'Authorization', token ? `Bearer ${token}` : null);
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';
    const isLoginRequest = requestUrl.includes('/auth/login');

    if (status === 401 && !isLoginRequest) {
      const requestToken = extractBearerToken(getHeader(error.config?.headers, 'Authorization'));
      const currentToken = getAuthToken();
      // Only clear the session if the 401 belongs to the active token (or no session exists).
      if ((!requestToken && !currentToken) || requestToken === currentToken) {
        clearAuthSession();
        if (unauthorizedHandler) {
          unauthorizedHandler(error.response?.data?.message || '');
        }
      }
    }

    return Promise.reject(error);
  }
);

export const apiErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.message === 'Network Error') return 'Cannot reach the server. Is the backend running on port 5000?';
  return fallback;
};

export default api;
