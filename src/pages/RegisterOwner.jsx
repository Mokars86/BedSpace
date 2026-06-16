import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';

const RegisterOwner = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: ''
  });
  const [idFile, setIdFile] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!idFile) {
      setError("National ID document is mandatory for Owner registration.");
      return;
    }

    setLoading(true);
    try {
      const authData = await register(formData.email, formData.password, { 
        role: 'owner', 
        name: formData.fullName, 
        phone: formData.phone 
      });
      
      const user = authData?.user;
      
      if (user && idFile) {
        // Upload the ID document
        const fileExt = idFile.name.split('.').pop();
        const fileName = `${user.id}_national_id.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('owner_ids')
          .upload(fileName, idFile);
          
        if (uploadError) {
          console.error("ID Upload failed:", uploadError);
          // Non-fatal for auth, but we should flag it or alert
        } else {
          // Update the profile with the document URL
          await supabase.from('profiles').update({
            national_id_url: fileName
          }).eq('id', user.id);
        }
      }
      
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
        <h1 style={{ color: 'var(--primary-color)', fontSize: '24px' }}>Register as Owner</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Create your account to list spaces</p>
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
        
        <div style={{ background: 'var(--bg-main)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
          <label style={{ fontSize: '14px', fontWeight: '600', color: 'var(--primary-color)', display: 'block', marginBottom: '8px' }}>
            National ID Card (Required)
          </label>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
            For transparency and credibility, all owners must verify their identity. Your document is securely stored in a private bucket.
          </p>
          <input 
            type="file" 
            accept="image/*,.pdf" 
            required
            onChange={(e) => setIdFile(e.target.files[0])} 
            style={{ fontSize: '14px' }}
          />
        </div>

        <button type="submit" className="btn" disabled={loading} style={{ marginTop: '16px', padding: '16px', fontSize: '16px' }}>
          {loading ? 'Registering & Uploading...' : 'Create Owner Account'}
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

export default RegisterOwner;
