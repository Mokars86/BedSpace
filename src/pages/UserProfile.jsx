import React, { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../supabase';
import { LogOut, Camera, Loader, Moon, Sun, Trash2 } from 'lucide-react';
import { applyNativeTheme } from '../utils/theme';

const UserProfile = () => {
  const { user, logout, refreshProfile } = useAuth();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [theme, setTheme] = useState(document.documentElement.getAttribute('data-theme') || 'light');
  const [notifications, setNotifications] = useState(true);

  const handleLogout = async () => {
    if (window.confirm("Are you sure you want to logout?")) {
      await logout();
      window.location.replace('/');
    }
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    applyNativeTheme(newTheme);
  };

  const handleDeleteAccount = async () => {
    if (window.confirm("CRITICAL WARNING: Are you sure you want to permanently delete your account? This action cannot be undone and will erase all your listings and reservations.")) {
      try {
        const { error } = await supabase.rpc('delete_user');
        if (error) throw error;
        logout(); // force logout after deletion
      } catch (err) {
        alert("Failed to delete account: " + err.message);
      }
    }
  };

  const handleFileChange = async (event) => {
    try {
      setUploading(true);
      
      if (!event.target.files || event.target.files.length === 0) {
        throw new Error('You must select an image to upload.');
      }

      const file = event.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-${Math.random()}.${fileExt}`;
      const filePath = `avatars/${fileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('BedSpace')
        .upload(filePath, file);

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data } = supabase.storage
        .from('BedSpace')
        .getPublicUrl(filePath);

      const publicUrl = data.publicUrl;

      // Update the user's profile in the database
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar: publicUrl })
        .eq('id', user.id);

      if (updateError) {
        throw updateError;
      }

      // Refresh the context to show the new image globally
      await refreshProfile();
      alert('Profile picture updated!');
    } catch (error) {
      alert(error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <div className="card" style={{ textAlign: 'center', background: 'var(--primary-color)', color: 'white', borderRadius: '24px', padding: '32px 16px', border: 'none', marginBottom: '24px' }}>
        
        <div style={{ position: 'relative', display: 'inline-block' }}>
          <img 
            src={user?.avatar || "https://i.pravatar.cc/150"} 
            alt="Profile" 
            style={{ width: '80px', height: '80px', borderRadius: '50%', border: '4px solid white', marginBottom: '16px', objectFit: 'cover' }} 
          />
          <button 
            onClick={() => fileInputRef.current.click()}
            disabled={uploading}
            style={{ position: 'absolute', bottom: '16px', right: '-8px', background: 'var(--bg-card)', color: 'var(--primary-color)', border: 'none', borderRadius: '50%', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }}
          >
            {uploading ? <Loader size={16} className="spin" /> : <Camera size={16} />}
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/*" 
            style={{ display: 'none' }} 
          />
        </div>

        <h2 style={{ fontSize: '24px', marginBottom: '4px' }}>{user?.name || 'Guest User'}</h2>
        <div style={{ fontSize: '14px', color: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
          {user?.role === 'owner' ? 'Verified Owner' : 'Verified Renter'}
          <div style={{ background: 'white', color: 'var(--primary-color)', width: '16px', height: '16px', borderRadius: '50%', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>✓</div>
        </div>
      </div>

      <div className="card">
        <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Profile Name</label>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', paddingTop: '8px' }}>
          <span style={{ fontSize: '16px', fontWeight: '500' }}>{user?.name || 'Guest User'}</span>
          <span style={{ color: 'var(--text-secondary)' }}>✏️</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: '16px' }}>
        <label style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>App Settings</label>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '8px', paddingTop: '8px', borderBottom: '1px solid var(--border-color)' }}>
          <span style={{ fontSize: '16px', fontWeight: '500' }}>Dark Mode</span>
          <button onClick={toggleTheme} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--primary-color)', display: 'flex', alignItems: 'center' }}>
            {theme === 'dark' ? <Sun size={24} /> : <Moon size={24} />}
          </button>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px' }}>
          <span style={{ fontSize: '16px', fontWeight: '500' }}>Push Notifications</span>
          <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={notifications} 
              onChange={() => setNotifications(!notifications)}
              style={{ width: '18px', height: '18px', accentColor: 'var(--primary-color)' }}
            />
          </label>
        </div>
      </div>

      <button className="btn" onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--bg-card)', color: 'var(--text-main)', border: '1px solid var(--border-color)', marginTop: '24px' }}>
        <LogOut size={20} />
        Logout
      </button>

      <button className="btn" onClick={handleDeleteAccount} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--bg-card)', color: 'var(--danger)', border: '1px solid var(--danger)', marginTop: '16px' }}>
        <Trash2 size={20} />
        Delete Account
      </button>
    </div>
  );
};

export default UserProfile;
