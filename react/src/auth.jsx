import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Cookies from 'js-cookie';
import { api, errorMessage, hashPassword, TOKEN_KEY } from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true); // true while checking an existing session

    // Restore the session on page load.
    useEffect(() => {
        if (!Cookies.get(TOKEN_KEY)) return setLoading(false);
        api.get('/user/session/auth')
            .then((r) => setUser(r.data.result))
            .catch(() => Cookies.remove(TOKEN_KEY))
            .finally(() => setLoading(false));
    }, []);

    // Any 401 from the API means the session is gone: drop it.
    useEffect(() => {
        const id = api.interceptors.response.use(
            (r) => r,
            (err) => {
                if (err.response?.status === 401 && Cookies.get(TOKEN_KEY)) {
                    Cookies.remove(TOKEN_KEY);
                    setUser(null);
                }
                return Promise.reject(err);
            }
        );
        return () => api.interceptors.response.eject(id);
    }, []);

    const login = useCallback(async (username, password) => {
        const { data } = await api.post('/user/session/auth', { username, password: hashPassword(password) });
        Cookies.set(TOKEN_KEY, data.result.access_token, { sameSite: 'strict' });
        const me = await api.get('/user/session/auth');
        setUser(me.data.result);
    }, []);

    const logout = useCallback(async () => {
        await api.get('/user/session/logout').catch(() => {});
        Cookies.remove(TOKEN_KEY);
        setUser(null);
    }, []);

    return (
        <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
    );
}

// Wrap pages that need a logged-in user.
export function RequireAuth({ children }) {
    const { user, loading } = useAuth();
    const location = useLocation();
    if (loading) return <p>Loading...</p>;
    if (!user) return <Navigate to={`/login?redirectTo=${encodeURIComponent(location.pathname)}`} replace />;
    return children;
}

export { errorMessage };
