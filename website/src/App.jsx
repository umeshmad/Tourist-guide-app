import React, { useState, useEffect } from 'react';
import Icon from './components/Icon';
import Login from './pages/Login';
import Register from './pages/Register';
import OwnerDashboard from './pages/OwnerDashboard';
import AdminDashboard from './pages/AdminDashboard';
import './index.css';

const ADMIN_PASSWORD = 'admin123';

function AdminLogin({ onAdminLogin, onBack }) {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = (e) => {
        e.preventDefault();
        if (password === ADMIN_PASSWORD) {
            onAdminLogin();
        } else {
            setError('Incorrect admin password.');
        }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-badge">
                        <Icon name="shield" style={{ width: '15px', height: '15px' }} />
                        <span>System Administration</span>
                    </div>
                    <h2 className="brand-title">Admin Access</h2>
                    <p className="brand-subtitle">Enter the admin password to manage owner approvals and hotel listings.</p>
                </div>

                {error && (
                    <div className="alert alert-error">
                        <Icon name="lock" style={{ width: '18px', height: '18px' }} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleLogin}>
                    <div className="form-group">
                        <label>Admin Password</label>
                        <input
                            className="ledger-input"
                            type="password"
                            placeholder="Enter admin password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <button type="submit" className="btn-navy">
                        <Icon name="shield" style={{ width: '18px', height: '18px' }} />
                        <span>Access Admin Panel</span>
                    </button>
                </form>

                <p className="auth-footer-text">
                    <a className="link" onClick={onBack}>← Back to Owner Login</a>
                </p>
            </div>
        </div>
    );
}

export default function App() {
    const getInitialUser = () => {
        try {
            const saved = sessionStorage.getItem('cc_owner');
            return saved ? JSON.parse(saved) : null;
        } catch (e) {
            return null;
        }
    };

    const isInitialAdmin = () => {
        return sessionStorage.getItem('cc_admin') === 'true';
    };

    const getInitialPage = () => {
        const hash = window.location.hash;
        if (hash === '#admin' || hash === '#admin-dash') {
            return isInitialAdmin() ? 'admin-dash' : 'admin-login';
        }
        return getInitialUser() ? 'owner-dash' : 'login';
    };

    const [page, setPage] = useState(getInitialPage);
    const [user, setUser] = useState(getInitialUser);

    const handleLogin = (userData) => {
        try { sessionStorage.setItem('cc_owner', JSON.stringify(userData)); } catch (e) {}
        setUser(userData);
        setPage('owner-dash');
    };

    const handleAdminLogin = () => {
        try { sessionStorage.setItem('cc_admin', 'true'); } catch (e) {}
        window.location.hash = '#admin';
        setPage('admin-dash');
    };

    const handleLogout = () => {
        try {
            sessionStorage.removeItem('cc_admin');
            sessionStorage.removeItem('cc_owner');
        } catch (e) {}
        window.location.hash = '';
        setUser(null);
        setPage('login');
    };

    const handleBackToLogin = () => {
        window.location.hash = '';
        setPage(user ? 'owner-dash' : 'login');
    };

    useEffect(() => {
        const handleHashChange = () => {
            const hash = window.location.hash;
            if (hash === '#admin' || hash === '#admin-dash') {
                const isAdmin = sessionStorage.getItem('cc_admin') === 'true';
                setPage(isAdmin ? 'admin-dash' : 'admin-login');
            } else if (page === 'admin-login' || page === 'admin-dash') {
                setPage(user ? 'owner-dash' : 'login');
            }
        };

        window.addEventListener('hashchange', handleHashChange);
        return () => window.removeEventListener('hashchange', handleHashChange);
    }, [page, user]);

    // Top nav for auth screens
    const AuthNav = () => (
        <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, height: '60px', background: 'rgba(15, 23, 42, 0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 32px', zIndex: 100 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '15px', fontWeight: 700, color: 'white', letterSpacing: '-0.01em' }}>
                    {page === 'admin-login' ? 'Tourist Guide — Admin Portal' : 'Tourist Guide — Hotel Portal'}
                </span>
            </div>
        </nav>
    );

    if (page === 'owner-dash' && user) {
        return <OwnerDashboard user={user} onLogout={handleLogout} />;
    }

    if (page === 'admin-dash') {
        return <AdminDashboard onLogout={handleLogout} />;
    }

    return (
        <>
            <AuthNav />
            <div style={{ paddingTop: '56px' }}>
                {page === 'login' && <Login onLogin={handleLogin} onSwitchToRegister={() => setPage('register')} />}
                {page === 'register' && <Register onSwitchToLogin={() => setPage('login')} />}
                {page === 'admin-login' && <AdminLogin onAdminLogin={handleAdminLogin} onBack={handleBackToLogin} />}
            </div>
        </>
    );
}
