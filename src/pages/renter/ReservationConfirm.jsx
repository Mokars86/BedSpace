import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { ChevronLeft, Info, MapPin, Phone } from 'lucide-react';

const ReservationConfirm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  
  const [ad, setAd] = useState(null);
  const [owner, setOwner] = useState(null);
  const [reservation, setReservation] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id, user?.id]);

  const fetchData = async () => {
    setLoading(true);
    
    // Fetch Ad
    const { data: adData } = await supabase.from('listings').select('*').eq('id', id).single();
    if (adData) {
      setAd(adData);
      // Fetch Owner Profile
      const { data: ownerData } = await supabase.from('profiles').select('name, is_verified').eq('id', adData.ownerId).single();
      if (ownerData) setOwner(ownerData);
    }

    // Fetch existing reservation for this user & ad if logged in
    if (user && user.role !== 'guest') {
      const { data: resData } = await supabase
        .from('reservations')
        .select('*')
        .eq('listingId', id)
        .eq('renterId', user.id)
        .eq('status', 'pending')
        .maybeSingle();
      if (resData) setReservation(resData);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (!reservation) return;

    const timer = setInterval(() => {
      const resTime = new Date(reservation.timestamp).getTime();
      const expiryTime = resTime + 24 * 60 * 60 * 1000;
      const now = new Date().getTime();
      const diff = expiryTime - now;

      if (diff <= 0) {
        setTimeLeft('00:00:00');
        clearInterval(timer);
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        setTimeLeft(`${hours} Hrs ${minutes} Min`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [reservation]);

  const handleReserve = async () => {
    // Insert reservation
    const { data, error } = await supabase.from('reservations').insert([{
      listingId: id,
      renterId: user.id,
      ownerId: ad.ownerId,
      renterName: user.name,
      status: 'pending',
      amount: ad.price,
      checkIn: ad.availableFrom
    }]).select().single();

    if (!error && data) {
      setReservation(data);
      // Instant Delisting Backup (In case trigger isn't setup yet)
      await supabase.from('listings').update({ isPublished: false }).eq('id', id);
    } else {
      alert("Failed to create reservation");
    }
  };

  if (loading) return <div style={{ padding: '24px', textAlign: 'center' }}>Loading...</div>;
  if (!ad) return <div style={{ padding: '24px', textAlign: 'center' }}>Listing not found.</div>;

  const hostName = owner?.name || 'Owner';

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
        <button onClick={() => navigate('/renter/browse')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '14px' }}>
          <ChevronLeft size={16} /> Back to Marketplace
        </button>
        <h2 style={{ fontSize: '16px', flex: 1, textAlign: 'right', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-main)', margin: 0 }}>
          Reservation Details
        </h2>
      </div>

      <div className="card" style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
        <img src={ad.image || 'https://via.placeholder.com/100'} alt="Room" style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover' }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div style={{ fontWeight: '800', fontSize: '16px', marginBottom: '4px' }}>{ad.designation || ad.title}</div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
            Host: <span style={{ fontWeight: '600' }}>{hostName}</span>
            {owner?.is_verified && (
              <span title="Verified Owner" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--primary-color)', color: 'white', borderRadius: '50%', width: '14px', height: '14px', fontSize: '9px' }}>✓</span>
            )}
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Rate: <span style={{ fontWeight: '800', color: 'var(--text-main)' }}>${Number(ad.price).toFixed(2)}</span></div>
        </div>
      </div>

      {!reservation ? (
        <div style={{ marginTop: '24px' }}>
          {user?.role === 'guest' ? (
            <button className="btn" onClick={() => {
              logout(); 
            }} style={{ background: 'var(--warning)', color: 'white' }}>
              Login to Reserve
            </button>
          ) : (
            <button className="btn" onClick={handleReserve} style={{ padding: '16px', fontSize: '16px' }}>Request Reservation</button>
          )}
        </div>
      ) : (
        <div style={{ marginTop: '24px' }}>
          
          <div style={{ background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '24px', marginBottom: '24px', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: 'var(--primary-color)', fontWeight: '800', fontSize: '18px', marginBottom: '16px' }}>
              🔵 RESERVATION STATUS: CONFIRMED
            </div>
            <div style={{ fontSize: '16px', fontWeight: '800', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
              ⏱️ CASH PAYMENT DUE IN: <span style={{ color: 'var(--danger)' }}>{timeLeft || 'Calculating...'}</span>
            </div>
          </div>

          <div style={{ marginBottom: '24px' }}>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
              <Info size={20} style={{ flexShrink: 0, color: 'var(--primary-color)' }} />
              <div>
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Crucial Policy Notice:</div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  You must meet the owner in person and pay the balance in cash within 24 hours of confirmation. If the countdown above reaches 00:00:00 before payment verification, this booking automatically expires, and the bedspace goes back online for other users.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <Info size={20} style={{ flexShrink: 0, color: 'var(--success)' }} />
              <div>
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Operational Step:</div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  Once cash is handed to {hostName}, the owner will mark this booking as paid on their dashboard to secure your stay.
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
              <Info size={20} style={{ flexShrink: 0, color: 'var(--warning)' }} />
              <div>
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>Caution & Verification:</div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  Always verify the property and the owner's identity in person before handing over any cash. Mokars Tech solely facilitates the booking connection and is not liable for any wrongdoing, misrepresentation, or disputes between renters and owners.
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '16px', marginTop: '32px' }}>
            <button className="btn" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--bg-card)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '12px' }}>
              📍 Get Directions to Host
            </button>
            <button className="btn" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'var(--bg-card)', color: 'var(--text-main)', border: '1px solid var(--border-color)', padding: '12px' }}>
              📞 Call {hostName.split(' ')[0]}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReservationConfirm;
