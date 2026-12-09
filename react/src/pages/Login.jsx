import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { errorMessage, useAuth } from '../auth';

export default function Login() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const redirectTo = params.get('redirectTo') || '/';
    const [form, setForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    if (user) return <Navigate to={redirectTo.startsWith('/') ? redirectTo : '/'} replace />;

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            await login(form.username, form.password);
            navigate(redirectTo.startsWith('/') ? redirectTo : '/', { replace: true });
        } catch (err) {
            setError(err.response?.status === 401 ? 'Invalid username or password.' : errorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <form onSubmit={submit}>
            <h2>Sign in</h2>
            {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}
            <p><input placeholder="Username" autoComplete="username" required value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })} /></p>
            <p><input type="password" placeholder="Password" autoComplete="current-password" required value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })} /></p>
            <button disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
            <p><Link to="/forgot">Forgot password?</Link></p>
        </form>
    );
}
