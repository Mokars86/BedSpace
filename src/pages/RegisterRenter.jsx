import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const RegisterRenter = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await register(formData.email, formData.password, { 
        role: 'renter', 
        name: formData.fullName, 
        phone: formData.phone 
      });
      // Navigation is handled by AuthContext onAuthStateChange if auto-login is enabled by Supabase
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ display: 'flex', flexDirection: 'column', padding: '32px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px', marginTop: '32px' }}>
        <img src="/favicon.png" alt="BedSpace Logo" style={{ width: '80px', height: '80px', borderRadius: '16px', marginBottom: '16px' }} />
        <h1 style={{ color: 'var(--primary-color)', fontSize: '24px' }}>Register as Renter</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Create your account to book spaces</p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {error && <div style={{ color: 'var(--danger)', fontSize: '14px', textAlign: 'center' }}>{error}</div>}
        <div>
          <label style={{ fontSize: '14px', fontWeight: '500' }}>Full Name</label>
          <input type="text" placeholder="John Doe" required value={formData.fullName} onChange={e => setFormData({...formData, fullName: e.target.value})} />
        </div>
        <div>
          <label style={{ fontSize: '14px', fontWeight: '500' }}>Phone Number</label>
          <input type="tel" placeholder="+1 234 567 8900" required value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} />
        </div>
        <div>
          <label style={{ fontSize: '14px', fontWeight: '500' }}>Email Address</label>
          <input type="email" placeholder="john@example.com" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
        </div>
        <div>
          <label style={{ fontSize: '14px', fontWeight: '500' }}>Password</label>
          <input type="password" placeholder="••••••••" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
        </div>

        <button type="submit" className="btn" disabled={loading} style={{ marginTop: '16px', padding: '16px', fontSize: '16px' }}>
          {loading ? 'Registering...' : 'Create Renter Account'}
        </button>
      </form>

      <div style={{ textAlign: 'center', marginTop: '24px' }}>
        <button onClick={() => navigate('/')} style={{ background: 'transparent', color: 'var(--primary-color)', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
          Back to Login
        </button>
      </div>
    </div>
  );
};

export default RegisterRenter;
