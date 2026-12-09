import { Route, Routes } from 'react-router-dom';
import { AuthProvider, RequireAuth } from './auth';
import Dashboard from './pages/Dashboard';
import Forgot from './pages/Forgot';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';

export default function App() {
    return (
        <AuthProvider>
            <main style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
                <h1>Lipat Admin</h1>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/forgot" element={<Forgot />} />
                    <Route path="/forgot/reset" element={<ResetPassword />} />
                    <Route path="/" element={<RequireAuth><Dashboard /></RequireAuth>} />
                </Routes>
            </main>
        </AuthProvider>
    );
}
