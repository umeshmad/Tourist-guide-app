import React, { useState } from 'react';
import Icon from '../components/Icon';
import BASE_URL from '../../../BackEnd/config.js';

export default function Login({ onLogin, onSwitchToRegister }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!email || !password) { setError('Please enter both email and password.'); return; }
        setLoading(true); setError('');
        try {
            const res = await fetch(`${BASE_URL}/owner/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (data.success) { onLogin(data.user); }
            else { setError(data.error || 'Invalid email or password.'); }
        } catch (err) {
            setError('Cannot connect to server. Please try again.');
        } finally { setLoading(false); }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-badge">
                        <Icon name="domain" style={{ width: '15px', height: '15px' }} />
                        <span>Hotel Partner Portal</span>
                    </div>
                    <h2 className="brand-title">Welcome Back</h2>
                    <p className="brand-subtitle">Sign in to manage your hotel listings on the Tourist Guide app.</p>
                </div>

                {error && (
                    <div className="alert alert-error">
                        <Icon name="error" style={{ width: '18px', height: '18px' }} />
                        <span>{error}</span>
                    </div>
                )}

                <form onSubmit={handleLogin}>
                    <div className="form-group">
                        <label>Email Address</label>
                        <input 
                            className="ledger-input" 
                            type="email" 
                            placeholder="name@yourhotel.com" 
                            value={email} 
                            onChange={e => setEmail(e.target.value)} 
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Password</label>
                        <input 
                            className="ledger-input" 
                            type="password" 
                            placeholder="Enter your password" 
                            value={password} 
                            onChange={e => setPassword(e.target.value)} 
                            required
                        />
                    </div>
                    <button type="submit" className="btn-navy" disabled={loading}>
                        {loading ? 'Signing in...' : (
                            <>
                                <Icon name="login" style={{ width: '18px', height: '18px' }} />
                                <span>Sign In</span>
                            </>
                        )}
                    </button>
                </form>

                <p className="auth-footer-text">
                    Don't have an account?{' '}
                    <a className="link" onClick={onSwitchToRegister}>Register here</a>
                </p>
            </div>
        </div>
    );
}
