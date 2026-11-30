import React, { useState } from 'react';
import Icon from '../components/Icon';
import BASE_URL from '../../../BackEnd/config.js';

export default function Register({ onSwitchToLogin }) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState(null);

    const handleRegister = async (e) => {
        e.preventDefault();
        if (!name || !email || !password) { setMsg({ type: 'error', text: 'Please fill in all required fields.' }); return; }
        setLoading(true); setMsg(null);
        try {
            const res = await fetch(`${BASE_URL}/owner/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, phone })
            });
            const data = await res.json();
            if (data.success) {
                setMsg({ type: 'success', text: 'Registration submitted successfully. Our admin team will review and activate your account within 24 hours.' });
                setName(''); setEmail(''); setPassword(''); setPhone('');
            } else {
                setMsg({ type: 'error', text: data.error || 'Registration failed.' });
            }
        } catch (err) {
            setMsg({ type: 'error', text: 'Cannot connect to server. Please try again.' });
        } finally { setLoading(false); }
    };

    return (
        <div className="auth-wrapper">
            <div className="auth-card">
                <div className="auth-header">
                    <div className="auth-badge">
                        <Icon name="person_add" style={{ width: '15px', height: '15px' }} />
                        <span>Partner Registration</span>
                    </div>
                    <h2 className="brand-title">Create Account</h2>
                    <p className="brand-subtitle">Register as a hotel owner to list your property on the Tourist Guide app.</p>
                </div>

                {msg && (
                    <div className={`alert ${msg.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                        <Icon name={msg.type === 'success' ? 'check_circle' : 'error'} style={{ width: '18px', height: '18px' }} />
                        <span>{msg.text}</span>
                    </div>
                )}

                <form onSubmit={handleRegister}>
                    <div className="form-group">
                        <label>Full Name *</label>
                        <input className="ledger-input" type="text" placeholder="John Silva" value={name} onChange={e => setName(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Email Address *</label>
                        <input className="ledger-input" type="email" placeholder="john@yourhotel.com" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Password *</label>
                        <input className="ledger-input" type="password" placeholder="Create a strong password" value={password} onChange={e => setPassword(e.target.value)} required />
                    </div>
                    <div className="form-group">
                        <label>Phone Number</label>
                        <input className="ledger-input" type="tel" placeholder="+94 77 123 4567" value={phone} onChange={e => setPhone(e.target.value)} />
                    </div>
                    <button type="submit" className="btn-navy" disabled={loading}>
                        {loading ? 'Submitting...' : <><Icon name="person_add" style={{ width: '18px', height: '18px' }} /> Create Account</>}
                    </button>
                </form>

                <p className="auth-footer-text">
                    Already have an account?{' '}
                    <a className="link" onClick={onSwitchToLogin}>Sign in</a>
                </p>
            </div>
        </div>
    );
}
