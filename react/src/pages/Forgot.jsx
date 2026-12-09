import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../api';

export default function Forgot() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [sent, setSent] = useState(false);
    const [busy, setBusy] = useState(false);

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            await api.get('/email_forgot_password', { params: { email } });
            setSent(true);
        } catch (err) {
            setError(errorMessage(err));
        } finally {
            setBusy(false);
        }
    };

    if (sent) {
        return (
            <div>
                <h2>Check your email</h2>
                <p>If that address belongs to an account, we sent a password reset link.</p>
                <Link to="/login">Back to login</Link>
            </div>
        );
    }

    return (
        <form onSubmit={submit}>
            <h2>Forgot password</h2>
            <p>Enter your email address to receive a reset link.</p>
            {error && <p role="alert" style={{ color: 'red' }}>{error}</p>}
            <p><input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} /></p>
            <button disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</button>
            <p><Link to="/login">Back to login</Link></p>
        </form>
    );
}
