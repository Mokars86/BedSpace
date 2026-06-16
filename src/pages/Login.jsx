import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      // The redirect is handled in App.jsx ProtectedRoutes via user state change
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '32px' }}>
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <img src="/favicon.png" alt="BedSpace Logo" style={{ width: '100px', height: '100px', borderRadius: '24px', margin: '0 auto 16px', display: 'block' }} />
        <h1 style={{ color: 'var(--primary-color)' }}>BedSpace</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Find your space today.</p>
      </div>

      <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {error && <div style={{ color: 'var(--danger)', fontSize: '14px', textAlign: 'center' }}>{error}</div>}
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Email</label>
          <input 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required 
            style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none' }}
            placeholder="Enter your email"
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Password</label>
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            required 
            style={{ padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', outline: 'none' }}
            placeholder="Enter your password"
          />
        </div>

        <button type="submit" className="btn" disabled={loading} style={{ padding: '16px', fontSize: '16px', marginTop: '8px' }}>
          {loading ? 'Logging in...' : 'Login'}
        </button>

        <div style={{ textAlign: 'center', fontSize: '13px', marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>New owner? </span>
            <span onClick={() => navigate('/register/owner')} style={{ color: 'var(--primary-color)', cursor: 'pointer', fontWeight: '600' }}>Register here</span>
          </div>
          <div>
            <span style={{ color: 'var(--text-secondary)' }}>New renter? </span>
            <span onClick={() => navigate('/register/renter')} style={{ color: 'var(--primary-color)', cursor: 'pointer', fontWeight: '600' }}>Register here</span>
          </div>
        </div>
      </form>

      <div style={{ textAlign: 'center', marginTop: '48px', fontSize: '12px', color: 'var(--text-secondary)' }}>
        Developed by <strong>Mokars Tech</strong>
      </div>
    </div>
  );
};

export default Login;
