import axios from 'axios';
import Cookies from 'js-cookie';
import { sha512 } from 'js-sha512';

export const TOKEN_KEY = 'admin_access_token';

// All requests go to the System module's API.
export const api = axios.create({
    // Under the same /lipat prefix as the app, so it also works behind a path-based reverse proxy.
    baseURL: import.meta.env.VITE_API_BASE || '/lipat/api/v1/system',
    headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
    const token = Cookies.get(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

// The server expects passwords as an uppercase SHA-512 hex string.
export const hashPassword = (plain) => sha512(plain).toUpperCase();

// Turn an API error response into a readable message.
export function errorMessage(err, fallback = 'Something went wrong') {
    const m = err.response?.data?.message;
    if (typeof m === 'string' && m) return m;
    const r = err.response?.data?.result;
    if (Array.isArray(m) && m.length) return m[0];
    if (m && typeof m === 'object') return Object.values(m)[0];
    return r && typeof r === 'object' && Object.values(r)[0] ? String(Object.values(r)[0]) : fallback;
}
