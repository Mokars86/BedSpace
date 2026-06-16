import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { Clock, FileText } from 'lucide-react';
import ReceiptModal from '../../components/ReceiptModal';

const RenterDashboard = () => {
  const { user } = useAuth();
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Receipt State
  const [receiptRes, setReceiptRes] = useState(null);
  const [receiptOwner, setReceiptOwner] = useState(null);

  useEffect(() => {
    if (user?.id) fetchReservations();
  }, [user?.id]);

  const fetchReservations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('reservations')
      .select('*, listings(*)')
      .eq('renterId', user.id);
    
    if (!error && data) {
      setReservations(data);
    }
    setLoading(false);
  };

  const handleOpenReceipt = async (res) => {
    // Fetch owner profile
    const { data: ownerData } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', res.ownerId)
      .single();
      
    setReceiptOwner(ownerData);
    setReceiptRes(res);
  };

  const calculateDaysLeft = (timestamp, activatedAt) => {
    const start = activatedAt ? new Date(activatedAt).getTime() : new Date(timestamp).getTime();
    const expiryDate = start + (30 * 24 * 60 * 60 * 1000); // 30 days
    const now = new Date().getTime();
    const diff = expiryDate - now;
    
    if (diff <= 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  return (
    <div>
      <h2 style={{ fontSize: '20px', marginBottom: '16px' }}>My Reservations</h2>
      
      {loading ? (
        <div style={{ textAlign: 'center', padding: '24px' }}>Loading reservations...</div>
      ) : reservations.length === 0 ? (
        <div style={{ textAlign: 'center', marginTop: '40px', color: 'var(--text-secondary)' }}>
          You have no reservations yet.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {reservations.map(res => {
            const daysLeft = calculateDaysLeft(res.timestamp, res.activatedAt);
            
            return (
              <div key={res.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px', margin: 0 }}>
                <div style={{ display: 'flex', gap: '16px' }}>
                  <img src={res.listings?.image || '/favicon.png'} alt="Room" style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover' }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 'bold', fontSize: '16px', marginBottom: '4px' }}>{res.listings?.title || res.listingId}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Check-in: {res.checkIn}</div>
                    <div style={{ fontSize: '16px', fontWeight: 'bold' }}>${Number(res.amount).toFixed(2)}</div>
                  </div>
                </div>
                
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span className={`status-badge status-${res.status}`}>
                      {res.status.charAt(0).toUpperCase() + res.status.slice(1)}
                    </span>
                  </div>
                  
                  {res.status === 'active' && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: daysLeft <= 5 ? 'var(--danger)' : 'var(--primary-color)', fontWeight: 'bold', fontSize: '14px' }}>
                        <Clock size={16} />
                        {daysLeft} days left
                      </div>
                      <button 
                        onClick={() => handleOpenReceipt(res)}
                        className="btn" 
                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '6px 12px', fontSize: '13px', background: 'var(--bg-main)', color: 'var(--text-main)', border: '1px solid var(--border-color)' }}
                      >
                        <FileText size={14} /> View Receipt
                      </button>
                    </div>
                  )}
                  {res.status === 'pending' && (
                    <div style={{ fontSize: '12px', color: 'var(--warning)', fontWeight: 'bold' }}>
                      Awaiting Cash Payment
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {receiptRes && (
        <ReceiptModal 
          reservation={receiptRes} 
          owner={receiptOwner} 
          onClose={() => { setReceiptRes(null); setReceiptOwner(null); }} 
        />
      )}
    </div>
  );
};

export default RenterDashboard;
