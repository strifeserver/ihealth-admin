import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { api, errorMessage, hashPassword } from '../api';

export default function ResetPassword() {
    const [params] = useSearchParams();
    const token = params.get('token');
    const hash = params.get('hash');
    const [form, setForm] = useState({ new_password: '', confirm_password: '' });
    const [error, setError] = useState('');
    const [done, setDone] = useState(false);
    const [busy, setBusy] = useState(false);

    if (!token || !hash) return <Navigate to="/login" replace />;

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        if (form.new_password.length < 6) return setError('Password must be at least 6 characters');
        if (form.new_password !== form.confirm_password) return setError('Passwords do not match');
        setBusy(true);
        try {
            await api.put('/reset_password', { token, hash, new_password: hashPassword(form.new_password) });
            setDone(true);
        } catch (err) {
            setError(errorMessage(err, 'Invalid or expired link'));
        } finally {
            setBusy(false);
        }
    };

    if (done) {
        return (
            <div>
                <h2>Success!</h2>
                <p>Your password has been reset.</p>
                <Link to="/login">Sign in with your new password</Link>
            </div>
        );
    }

    return (
        <form onSubmit={submit}>
            <h2>Reset password</h2>
            {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}
            <p><input type="password" placeholder="New password" autoComplete="new-password" value={form.new_password}
                onChange={(e) => setForm({ ...form, new_password: e.target.value })} /></p>
            <p><input type="password" placeholder="Confirm password" autoComplete="new-password" value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} /></p>
            <button disabled={busy}>{busy ? 'Saving...' : 'Reset password'}</button>
        </form>
    );
}
