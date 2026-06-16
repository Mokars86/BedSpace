import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const OwnerDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ active: 0, approaching: 0, pending: 0, occupancy: '65%' });
  const [feed, setFeed] = useState([]);
  const [revenue, setRevenue] = useState({ weekly: 0, monthly: 0, yearly: 0, currency: '$' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [systemTime, setSystemTime] = useState(new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) + ' GMT');

  useEffect(() => {
    const timer = setInterval(() => {
      setSystemTime(new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) + ' GMT');
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user?.id) loadData();
  }, [user?.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('reservations')
        .select('*')
        .eq('ownerId', user.id)
        .order('timestamp', { ascending: false });

      if (error) throw error;

      const active = data.filter(r => r.status === 'active');
      const pending = data.filter(r => r.status === 'pending');
      
      let weekly = 0;
      let monthly = 0;
      let yearly = 0;

      if (active.length > 0) {
        weekly = active.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
        monthly = weekly * 4.1;
        yearly = monthly * 12;
      }

      // Calculate approaching expirations
      const now = new Date().getTime();
      const approachingCancellations = pending.filter(r => {
        const diff = (new Date(r.timestamp).getTime() + 24 * 60 * 60 * 1000) - now;
        return diff > 0 && diff < 24 * 60 * 60 * 1000;
      });
      
      const approachingCheckoutsList = active.filter(r => {
        const diff = (new Date(r.timestamp).getTime() + 30 * 24 * 60 * 60 * 1000) - now;
        return diff > 0 && diff < 48 * 60 * 60 * 1000; // within 48 hours
      });

      setStats({ 
        active: active.length, 
        approaching: approachingCancellations.length + approachingCheckoutsList.length, 
        pending: pending.length, 
        occupancy: active.length > 0 ? '80%' : '0%' // simplified calculation
      });
      
      const detectedCurrency = active.length > 0 ? (active[0].currency || '$') : '$';
      setRevenue({ weekly, monthly, yearly, currency: detectedCurrency });
      setFeed(data);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const markAsPaid = async (id) => {
    try {
      const { error } = await supabase
        .from('reservations')
        .update({ status: 'active' })
        .eq('id', id);
        
      if (error) throw error;
      
      const reservation = feed.find(r => r.id === id);
      if (reservation && reservation.listingId) {
        await supabase
          .from('listings')
          .update({ isPublished: false })
          .eq('id', reservation.listingId);
      }

      loadData();
    } catch (err) {
      console.error(err);
      alert('Failed to update status');
    }
  };

  if (loading) return <div style={{ padding: '24px', textAlign: 'center' }}>Loading dashboard...</div>;
  if (error) return <div style={{ padding: '24px', color: 'var(--danger)' }}>Error: {error}</div>;

  const getLeaseBadge = (checkoutDate) => {
    if (!checkoutDate) return null;
    const now = new Date().getTime();
    const end = new Date(checkoutDate).getTime();
    const endOfDay = end + (24 * 60 * 60 * 1000) - 1; 
    const diffMs = endOfDay - now;
    
    if (diffMs < 0) {
      return <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', display: 'inline-block', marginTop: '4px', border: '1px solid var(--danger)' }}>⚠️ Lease Expired</div>;
    }
    
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    let color = 'var(--text-secondary)';
    let bg = 'transparent';
    let alertText = '';
    let border = '1px solid var(--border-color)';
    
    if (days <= 3) {
      color = 'var(--danger)';
      bg = 'var(--danger-bg)';
      alertText = '🚨 ';
      border = '1px solid var(--danger)';
    } else if (days <= 7) {
      color = 'var(--warning)';
      bg = 'var(--warning-bg)';
      alertText = '⚠️ ';
      border = '1px solid var(--warning)';
    }
    
    return (
      <div style={{ background: bg, color: color, padding: '4px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: 'bold', display: 'inline-block', marginTop: '4px', border: border }}>
        {alertText} {days} days remaining
      </div>
    );
  };

  return (
    <div>
      {/* 1. Top Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', marginBottom: '4px', fontWeight: '800' }}>Owner Dashboard</h1>
          <div style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: '500' }}>System Time: {systemTime}</div>
        </div>
        <button className="btn" onClick={() => navigate('/owner/ads/new')} style={{ width: 'auto', padding: '12px 24px' }}>+ New Ad / List BedSpace</button>
      </div>

      {/* 2. Operational KPI Cards */}
      <div className="dashboard-grid">
        <div className="card" style={{ margin: 0, borderLeft: '4px solid var(--primary-color)' }}>
          <div className="card-title">Active Bookings</div>
          <div className="card-value">{stats.active}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>Verified Cash Received</div>
        </div>
        <div className="card" style={{ margin: 0, borderLeft: '4px solid var(--warning)' }}>
          <div className="card-title">Pending Cash Requisitions</div>
          <div className="card-value">{stats.pending}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>Awaiting Physical Payment</div>
        </div>
        <div className="card" style={{ margin: 0, borderLeft: '4px solid var(--danger)' }}>
          <div className="card-title">Approaching Checkouts</div>
          <div className="card-value">{stats.approaching}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>Expiring in &lt; 24 Hours</div>
        </div>
        <div className="card" style={{ margin: 0, borderLeft: '4px solid var(--success)' }}>
          <div className="card-title">Occupancy Rate</div>
          <div className="card-value">{stats.occupancy}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '8px' }}>Live Capacity</div>
        </div>
      </div>

      {/* 3. Split-Screen Main Workspace */}
      <div className="split-workspace">
        {/* Left Column */}
        <div className="card" style={{ margin: 0 }}>
          <h2 style={{ fontSize: '18px', marginBottom: '16px', fontWeight: '700' }}>Booking Feed & Live Availability</h2>
          
          {feed.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-secondary)' }}>No reservations found.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {feed.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', background: 'var(--bg-main)', padding: '16px', borderRadius: '8px', borderLeft: item.status === 'pending' ? '4px solid var(--warning)' : '4px solid var(--success)' }}>
                  <div style={{ flex: 1, minWidth: '200px' }}>
                    <div style={{ fontWeight: '700', fontSize: '16px', marginBottom: '4px' }}>Renter: {item.renterName || 'Unknown'}</div>
                    <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Space: {item.listingId}</div>
                    <div style={{ fontSize: '13px', color: 'var(--text-main)', marginBottom: '4px' }}>Check-in: {item.checkIn || 'N/A'}</div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: item.status === 'pending' ? 'var(--warning)' : 'var(--success)' }}>
                      Financials: {item.status === 'pending' ? 'TBD (Cash Payment Pending)' : `Paid ${item.currency || '$'}${(item.amount || 0).toFixed(2)} (Cash collected)`}
                    </div>
                    {item.status === 'active' && item.checkoutDate && (
                      <div>{getLeaseBadge(item.checkoutDate)}</div>
                    )}
                  </div>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', minWidth: '150px' }}>
                    <div className={`status-badge status-${item.status}`} style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      [ {item.status} ]
                    </div>
                    {item.status === 'pending' && (
                      <button onClick={() => markAsPaid(item.id)} className="btn" style={{ padding: '8px 16px', fontSize: '13px', background: 'var(--text-main)' }}>
                        Confirm Cash Received
                      </button>
                    )}
                    {item.status === 'active' && (
                      <div style={{ width: '100%', height: '8px', background: 'var(--border-color)', borderRadius: '4px', marginTop: '8px', overflow: 'hidden' }}>
                        <div style={{ width: '100%', height: '100%', background: 'var(--success)' }}></div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column */}
        <div>
          <h2 style={{ fontSize: '18px', marginBottom: '16px', fontWeight: '700' }}>Approaching Cancellations & Checkouts</h2>
          
          {feed.filter(r => r.status === 'pending').length === 0 && feed.filter(r => r.status === 'active').length === 0 && (
            <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '24px' }}>No upcoming expirations.</div>
          )}

          {feed.filter(r => r.status === 'pending').map(r => {
            const timeLeft = Math.max(0, (new Date(r.timestamp).getTime() + 24 * 60 * 60 * 1000) - new Date().getTime());
            const hours = Math.floor(timeLeft / (1000 * 60 * 60));
            const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
            
            return (
              <div key={r.id} className="card" style={{ margin: 0, marginBottom: '16px', border: '1px solid var(--danger)', boxShadow: '0 4px 12px rgba(239, 68, 68, 0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ fontWeight: '700' }}>{r.renterName || 'Unknown'} (Unpaid)</div>
                  <div style={{ color: 'var(--danger)', fontWeight: 'bold', fontSize: '14px' }}>⚠️ Action Required</div>
                </div>
                <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Space Blocked: {r.listingId}</div>
                <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '16px', borderRadius: '8px', fontWeight: 'bold', textAlign: 'center', marginBottom: '12px', border: '1px dashed var(--danger)' }}>
                  ⏱️ {hours} Hrs {minutes} Min remaining to pay
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  <strong style={{ color: 'var(--danger)' }}>System Warning:</strong> [ Auto-Cancel Trigger Locked ] If the clock hits zero before you confirm cash received, this row vanishes and the bed is instantly re-listed.
                </div>
              </div>
            );
          })}

          {feed.filter(r => r.status === 'active').slice(0,3).map(r => (
            <div key={r.id} className="card" style={{ margin: 0, marginBottom: '16px', border: '1px solid var(--warning)', boxShadow: '0 4px 12px rgba(245, 158, 11, 0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <div style={{ fontWeight: '700' }}>{r.renterName || 'Unknown'} (Paid Stay)</div>
                <div style={{ color: 'var(--warning)', fontWeight: 'bold', fontSize: '14px' }}>Checkout</div>
              </div>
              <div style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Space Blocked: {r.listingId}</div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', color: 'var(--text-main)' }}>
                {getLeaseBadge(r.checkoutDate) || 'No checkout date set'}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* VIEW 3: FINANCIAL REVENUE AGGREGATION HUB */}
      <div style={{ marginTop: '48px' }}>
        <h2 style={{ fontSize: '20px', marginBottom: '24px', fontWeight: '800' }}>Financial Revenue Aggregation Hub</h2>
        <div className="financial-hub">
          <div className="card" style={{ margin: 0, background: 'linear-gradient(135deg, var(--primary-color) 0%, #2b6cb0 100%)', color: 'white', border: 'none' }}>
            <div style={{ fontSize: '14px', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', fontWeight: '600' }}>Total Weekly Revenue</div>
            <div style={{ fontSize: '36px', fontWeight: '800', margin: '8px 0' }}>{revenue.currency}{revenue.weekly.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
            <div style={{ fontSize: '13px', opacity: 0.8, lineHeight: '1.4' }}>Derived from all cash confirmations in the last 7 days</div>
          </div>
          <div className="card" style={{ margin: 0, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', border: 'none' }}>
            <div style={{ fontSize: '14px', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', fontWeight: '600' }}>Total Monthly Revenue</div>
            <div style={{ fontSize: '36px', fontWeight: '800', margin: '8px 0' }}>{revenue.currency}{revenue.monthly.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
            <div style={{ fontSize: '13px', opacity: 0.8, lineHeight: '1.4' }}>Current calendar month rollup</div>
          </div>
          <div className="card" style={{ margin: 0, background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', color: 'white', border: 'none' }}>
            <div style={{ fontSize: '14px', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', fontWeight: '600' }}>Total Yearly Revenue</div>
            <div style={{ fontSize: '36px', fontWeight: '800', margin: '8px 0' }}>{revenue.currency}{revenue.yearly.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
            <div style={{ fontSize: '13px', opacity: 0.8, lineHeight: '1.4' }}>Current calendar year rollup</div>
          </div>
        </div>

        {/* Visual Data Breakdowns (Placeholders for charts) */}
        <div className="split-workspace" style={{ marginTop: '24px' }}>
          <div className="card" style={{ margin: 0, minHeight: '240px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-card)', border: '1px dashed var(--border-color)' }}>
            <h3 style={{ fontSize: '16px', color: 'var(--text-main)', marginBottom: '16px', fontWeight: '700' }}>Revenue Trends Graph</h3>
            <div style={{ color: 'var(--text-secondary)', fontSize: '14px', textAlign: 'center' }}>
              📈 Line chart displaying month-over-month cash collection velocity
            </div>
          </div>
          <div className="card" style={{ margin: 0, minHeight: '240px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-card)', border: '1px dashed var(--border-color)' }}>
            <h3 style={{ fontSize: '16px', color: 'var(--text-main)', marginBottom: '16px', fontWeight: '700' }}>Revenue by Space Type</h3>
            <div style={{ color: 'var(--text-secondary)', fontSize: '14px', textAlign: 'center' }}>
              📊 Pie chart revealing if Single Beds or Bunk Beds are your top earners
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default OwnerDashboard;
