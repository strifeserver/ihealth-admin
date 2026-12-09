import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';

export default function Dashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    return (
        <div>
            <p>Welcome, {user.name} ({user.email_address})</p>
            <button onClick={async () => { await logout(); navigate('/login'); }}>Logout</button>
        </div>
    );
}
