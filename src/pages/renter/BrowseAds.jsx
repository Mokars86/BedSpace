import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabase';
import { Search, MapPin, Calendar, X } from 'lucide-react';

const BrowseAds = () => {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [previewImage, setPreviewImage] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchAds();
  }, []);

  const fetchAds = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('listings').select('*, profiles(*)').eq('isPublished', true);
    if (!error && data) {
      setAds(data);
    }
    setLoading(false);
  };

  const filteredAds = ads.filter(ad => {
    if (searchQuery && !ad.title.toLowerCase().includes(searchQuery.toLowerCase()) && !(ad.designation && ad.designation.toLowerCase().includes(searchQuery.toLowerCase()))) {
      return false;
    }
    if (activeFilter === 'Completed' || activeFilter === 'Pending Payments') {
      return false; 
    }
    return true;
  });

  return (
    <div>
      {/* Fullscreen Image Preview Overlay */}
      {previewImage && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.85)',
          backdropFilter: 'blur(8px)',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          <button 
            onClick={() => setPreviewImage(null)}
            style={{
              position: 'absolute', top: 'calc(20px + env(safe-area-inset-top, 0px))', right: '20px',
              background: 'rgba(255,255,255,0.2)', color: 'white', border: 'none',
              borderRadius: '50%', width: '40px', height: '40px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer'
            }}
          >
            <X size={24} />
          </button>
          <img 
            src={previewImage} 
            alt="Preview" 
            style={{ maxWidth: '95%', maxHeight: '80vh', objectFit: 'contain', borderRadius: '12px' }} 
          />
        </div>
      )}

      {/* Search & Filter Strip */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ position: 'relative', marginBottom: '16px' }}>
          <Search size={20} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search spaces..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '14px 14px 14px 44px', borderRadius: '12px', border: '1px solid var(--border-color)', margin: 0, boxShadow: 'var(--shadow-sm)' }}
          />
        </div>
        
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none' }}>
          {['All', 'Active', 'Completed', 'Pending Payments'].map(filter => (
            <button 
              key={filter}
              onClick={() => setActiveFilter(filter)}
              style={{ 
                padding: '8px 18px', 
                borderRadius: '24px', 
                whiteSpace: 'nowrap',
                border: activeFilter === filter ? 'none' : '1px solid var(--border-color)', 
                background: activeFilter === filter ? 'var(--primary-color)' : 'var(--bg-card)',
                color: activeFilter === filter ? 'white' : 'var(--text-secondary)',
                fontWeight: '600',
                cursor: 'pointer',
                fontSize: '13px',
                transition: 'all 0.2s ease',
                boxShadow: activeFilter === filter ? '0 4px 10px rgba(59, 130, 246, 0.3)' : 'none'
              }}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>
      
      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>Loading spaces...</div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
          {filteredAds.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '40px 0' }}>No spaces found matching your criteria.</div>
          ) : filteredAds.map(ad => (
            <div key={ad.id} className="card fade-in" style={{ margin: 0, padding: 0, overflow: 'hidden', border: 'none', boxShadow: 'var(--shadow-md)', borderRadius: '20px' }}>
              <div 
                style={{ position: 'relative', cursor: 'pointer' }} 
                onClick={() => setPreviewImage(ad.image || 'https://via.placeholder.com/400x300')}
              >
                <img src={ad.image || 'https://via.placeholder.com/400x300'} alt="Room" style={{ width: '100%', height: '220px', objectFit: 'cover' }} />
                <div style={{ 
                  position: 'absolute', bottom: '12px', right: '12px', 
                  background: 'rgba(0,0,0,0.6)', color: 'white', padding: '6px 12px', 
                  borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', backdropFilter: 'blur(4px)'
                }}>
                  Tap to Preview
                </div>
              </div>
              
              <div style={{ padding: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontWeight: '800', fontSize: '19px', color: 'var(--text-main)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      {ad.designation || ad.title}
                      {ad.profiles?.is_verified && (
                        <span title="Verified Owner" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-color)', color: 'white', borderRadius: '50%', width: '18px', height: '18px', fontSize: '11px' }}>✓</span>
                      )}
                    </div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <MapPin size={14} /> {ad.title} {ad.spaceType && `• ${ad.spaceType}`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '22px', fontWeight: '900', color: 'var(--primary-color)' }}>
                      {ad.currency || '$'}{Number(ad.price).toFixed(2)}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontWeight: '600' }}>per month</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '20px', background: 'var(--primary-light)', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(59, 130, 246, 0.1)' }}>
                  <Calendar size={16} color="var(--primary-color)" />
                  <span style={{ color: 'var(--primary-dark)', fontSize: '13px', fontWeight: '700' }}>
                    Available From: {ad.availableFrom}
                  </span>
                </div>

                <button 
                  className="btn" 
                  onClick={() => navigate(`/renter/reservation/${ad.id}`)}
                  style={{ width: '100%', padding: '16px', fontSize: '16px', borderRadius: '14px' }}
                >
                  View Details & Reserve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default BrowseAds;
