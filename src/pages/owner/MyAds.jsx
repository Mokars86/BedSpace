import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const MyAds = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [ads, setAds] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchData();
    }
  }, [user?.id]);

  const fetchData = async () => {
    setLoading(true);
    // Fetch Ads
    const { data: adsData, error: adsError } = await supabase
      .from('listings')
      .select('*')
      .eq('ownerId', user.id);
      
    // Fetch Reservations to see which ads are currently blocked/reserved
    const { data: resData, error: resError } = await supabase
      .from('reservations')
      .select('*')
      .eq('ownerId', user.id)
      .in('status', ['pending', 'active']);

    if (!adsError && adsData) {
      // Filter out dummy walk-in listings which lack a proper designation
      const filteredAds = adsData.filter(ad => ad.type && ad.type !== 'WALKIN');
      setAds(filteredAds);
    }
    if (!resError && resData) setReservations(resData);
    
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this advertisement?")) {
      const { error } = await supabase.from('listings').delete().eq('id', id);
      if (error) {
        alert("Failed to delete ad: " + error.message);
      } else {
        setAds(ads.filter(ad => ad.id !== id));
      }
    }
  };

  const togglePublish = async (id, currentStatus, isReserved) => {
    if (isReserved) return; // Cannot toggle visibility if reserved
    
    const { error } = await supabase
      .from('listings')
      .update({ isPublished: !currentStatus })
      .eq('id', id);
      
    if (!error) {
      setAds(ads.map(ad => ad.id === id ? { ...ad, isPublished: !currentStatus } : ad));
    }
  };

  return (
    <div>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '24px', background: 'var(--primary-color)', color: 'white', marginBottom: '16px' }}>
        <h2 style={{ fontSize: '18px', margin: 0, fontWeight: '700' }}>MY BEDSPACE ADS</h2>
        <button onClick={() => navigate('/owner/ads/new')} style={{ background: 'white', color: 'var(--primary-color)', border: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '14px', fontWeight: 'bold', cursor: 'pointer' }}>
          + New Ad
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px' }}>Loading ads...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {ads.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No ads created yet.</div>
          ) : ads.map(ad => {
            // Check if there is an active or pending reservation for this listing
            const activeRes = reservations.find(r => r.listingId === ad.id);
            const isReserved = !!activeRes;
            
            let remainingWindow = null;
            if (activeRes && activeRes.status === 'pending') {
              const diff = (new Date(activeRes.timestamp).getTime() + 24 * 60 * 60 * 1000) - new Date().getTime();
              if (diff > 0) {
                const hours = Math.floor(diff / (1000 * 60 * 60));
                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                remainingWindow = `⏱️ ${hours} Hours, ${minutes} Minutes to Pay`;
              } else {
                remainingWindow = 'Expired (Awaiting Cleanup)';
              }
            }

            return (
              <div key={ad.id} className="card" style={{ display: 'flex', gap: '16px', margin: 0, opacity: isReserved ? 0.9 : 1, border: isReserved ? '1px solid var(--warning)' : 'none' }}>
                <img src={ad.image || 'https://via.placeholder.com/100'} alt="Room" style={{ width: '100px', height: '100px', borderRadius: '8px', objectFit: 'cover' }} />
                
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '4px' }}>
                      {ad.designation || ad.title} {ad.spaceType && <span style={{fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 'normal'}}>({ad.spaceType})</span>}
                    </div>
                    {isReserved ? (
                      <span className="status-badge" style={{ background: '#fef3c7', color: 'var(--warning)', whiteSpace: 'nowrap' }}>Reserved Tag</span>
                    ) : (
                      <span className="status-badge" style={{ background: '#dcfce7', color: 'var(--success)', whiteSpace: 'nowrap' }}>Active Tag</span>
                    )}
                  </div>
                  
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                    Available From: {ad.availableFrom} &nbsp;|&nbsp; Rate: {ad.currency || '$'}{Number(ad.price).toFixed(2)}
                  </div>
                  
                  <div style={{ fontSize: '13px', marginBottom: '8px', fontWeight: '500' }}>
                    Current Status: {isReserved ? (
                      activeRes.status === 'pending' ? (
                        <span style={{ color: 'var(--warning)' }}>🟠 Reserved by {activeRes.renterName}</span>
                      ) : (
                        <span style={{ color: 'var(--primary-color)' }}>🔵 Occupied by {activeRes.renterName}</span>
                      )
                    ) : (
                      <span style={{ color: 'var(--success)' }}>🟢 Listed on Marketplace</span>
                    )}
                  </div>

                  {remainingWindow && (
                    <div style={{ fontSize: '13px', color: 'var(--danger)', fontWeight: 'bold', marginBottom: '8px' }}>
                      Remaining Window: {remainingWindow}
                    </div>
                  )}
                  
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '8px', marginTop: 'auto' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      Visibility Control: {isReserved ? '(Disabled due to reservation)' : ''}
                    </span>
                    <label style={{ position: 'relative', display: 'inline-block', width: '36px', height: '20px', opacity: isReserved ? 0.5 : 1 }}>
                      <input type="checkbox" checked={ad.isPublished} onChange={() => togglePublish(ad.id, ad.isPublished, isReserved)} disabled={isReserved} style={{ opacity: 0, width: 0, height: 0 }} />
                      <span style={{
                        position: 'absolute', cursor: isReserved ? 'not-allowed' : 'pointer', top: 0, left: 0, right: 0, bottom: 0,
                        backgroundColor: ad.isPublished ? 'var(--primary-color)' : '#ccc',
                        transition: '.4s', borderRadius: '20px'
                      }}>
                        <span style={{
                          position: 'absolute', content: '""', height: '16px', width: '16px', left: ad.isPublished ? '18px' : '2px', bottom: '2px',
                          backgroundColor: 'white', transition: '.4s', borderRadius: '50%'
                        }}></span>
                      </span>
                    </label>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '12px' }}>
                    <button onClick={() => navigate(`/owner/ads/edit/${ad.id}`)} className="btn" style={{ flex: 1, padding: '6px 12px', fontSize: '13px', background: 'var(--bg-card)', color: 'var(--primary-color)', border: '1px solid var(--primary-color)' }}>Edit Ad</button>
                    <button onClick={() => handleDelete(ad.id)} className="btn" disabled={isReserved} style={{ flex: 1, padding: '6px 12px', fontSize: '13px', background: 'var(--bg-card)', color: isReserved ? '#ccc' : 'var(--danger)', border: `1px solid ${isReserved ? '#ccc' : 'var(--danger)'}`, opacity: isReserved ? 0.5 : 1 }} title={isReserved ? "Cannot delete reserved ad" : "Delete Ad"}>Delete Ad</button>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyAds;
