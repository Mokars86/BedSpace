import React, { useState, useEffect } from 'react';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { Search, Plus, X, Edit, Trash2, CheckCircle, FileText } from 'lucide-react';
import LeaseAgreementModal from '../../components/LeaseAgreementModal';

const RenterLedger = () => {
  const { user } = useAuth();
  const [filter, setFilter] = useState('All');
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLeaseFor, setShowLeaseFor] = useState(null);

  // Walk-in form state
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [availableAds, setAvailableAds] = useState([]);
  const [walkInForm, setWalkInForm] = useState({
    customSpaceName: '',
    renterName: '',
    amount: '',
    checkIn: new Date().toISOString().split('T')[0],
    checkoutDate: '',
    spaceType: 'BedSpace',
    customSpaceType: '',
    currency: '$'
  });
  const [editReservationId, setEditReservationId] = useState(null);
  const [submittingWalkIn, setSubmittingWalkIn] = useState(false);
  const [walkInError, setWalkInError] = useState('');

  const resetForm = () => {
    setEditReservationId(null);
    setWalkInForm({ customSpaceName: '', renterName: '', amount: '', checkIn: new Date().toISOString().split('T')[0], checkoutDate: '', spaceType: 'BedSpace', customSpaceType: '', currency: '$' });
  };

  useEffect(() => {
    if (user?.id) {
      fetchReservations();
    }
  }, [user?.id]);

  const fetchReservations = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('reservations')
      .select('*, listings(title, designation)')
      .eq('ownerId', user.id);
    
    if (!error && data) {
      setReservations(data);
    }
    setLoading(false);
  };

  const fetchAvailableAds = async () => {
    const { data, error } = await supabase
      .from('listings')
      .select('*')
      .eq('ownerId', user.id)
      .eq('isPublished', true);
      
    if (!error && data) {
      setAvailableAds(data);
    }
  };

  const handleOpenWalkIn = () => {
    fetchAvailableAds();
    resetForm();
    setShowWalkInModal(true);
  };

  const handleEdit = (r) => {
    setEditReservationId(r.id);
    const sType = ['BedSpace', 'Single Bedroom', 'Single Bedroom SC', 'Chamber & Hall', 'Flat'].includes(r.spaceType) ? r.spaceType : 'Other';
    setWalkInForm({
      customSpaceName: r.listings?.title || r.listings?.designation || `Space #${r.listingId}`,
      renterName: r.renterName || '',
      amount: r.amount || '',
      checkIn: r.checkIn || '',
      checkoutDate: r.checkoutDate || '',
      spaceType: sType,
      customSpaceType: sType === 'Other' ? (r.spaceType || '') : '',
      currency: r.currency || '$'
    });
    setShowWalkInModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this ledger entry?")) {
      const { error } = await supabase.from('reservations').delete().eq('id', id);
      if (error) {
        alert("Failed to delete: " + error.message);
      } else {
        setReservations(reservations.filter(r => r.id !== id));
      }
    }
  };

  const handleMarkAsPaid = async (id) => {
    if (!window.confirm("Mark as paid? This will generate a lease contract.")) return;

    const { error } = await supabase.from('reservations').update({ status: 'active' }).eq('id', id);
    if (error) {
      alert("Failed to mark as paid: " + error.message);
    } else {
      const reservation = reservations.find(r => r.id === id);
      if (reservation && reservation.listingId) {
        await supabase.from('listings').update({ isPublished: false }).eq('id', reservation.listingId);
      }
      const updatedReservation = { ...reservation, status: 'active' };
      setReservations(reservations.map(r => r.id === id ? updatedReservation : r));
      setShowLeaseFor(updatedReservation); // Show the lease agreement
    }
  };

  const handleWalkInChange = (e) => {
    const { name, value } = e.target;
    setWalkInForm(prev => ({ ...prev, [name]: value }));
  };

  const submitWalkIn = async (e) => {
    e.preventDefault();
    setWalkInError('');
    
    if (!walkInForm.customSpaceName || !walkInForm.renterName || !walkInForm.amount || !walkInForm.checkIn || !walkInForm.checkoutDate) {
      setWalkInError("Please fill in all fields.");
      return;
    }
    
    setSubmittingWalkIn(true);
    const finalSpaceType = walkInForm.spaceType === 'Other' ? walkInForm.customSpaceType : walkInForm.spaceType;

    if (editReservationId) {
      const { error: updateError } = await supabase
        .from('reservations')
        .update({
          renterName: walkInForm.renterName,
          amount: parseFloat(walkInForm.amount),
          checkIn: walkInForm.checkIn,
          checkoutDate: walkInForm.checkoutDate,
          spaceType: finalSpaceType,
          currency: walkInForm.currency,
        })
        .eq('id', editReservationId);
        
      if (updateError) {
        setWalkInError(updateError.message);
        setSubmittingWalkIn(false);
        return;
      }
      
      setReservations(reservations.map(r => r.id === editReservationId ? { ...r, renterName: walkInForm.renterName, amount: walkInForm.amount, checkIn: walkInForm.checkIn, checkoutDate: walkInForm.checkoutDate, spaceType: finalSpaceType, currency: walkInForm.currency } : r));
      setShowWalkInModal(false);
      resetForm();
      setSubmittingWalkIn(false);
      return;
    }
    
    // Create an unlisted listing for this space since we need a listingId
    const { data: newListing, error: listingError } = await supabase
      .from('listings')
      .insert([{
        ownerId: user.id,
        title: walkInForm.customSpaceName,
        designation: 'WALKIN',
        price: parseFloat(walkInForm.amount),
        isPublished: false,
        type: finalSpaceType
      }])
      .select('id')
      .single();
      
    if (listingError) {
      setWalkInError("Failed to create space record: " + listingError.message);
      setSubmittingWalkIn(false);
      return;
    }

    // Create instant active reservation
    const { data: newReservation, error: insertError } = await supabase
      .from('reservations')
      .insert([{
        listingId: newListing.id,
        ownerId: user.id,
        renterName: walkInForm.renterName,
        status: 'active', // Instantly active since they paid cash
        amount: parseFloat(walkInForm.amount),
        checkIn: walkInForm.checkIn,
        checkoutDate: walkInForm.checkoutDate,
        spaceType: finalSpaceType,
        currency: walkInForm.currency,
        renterId: null // Crucial: Allow null since they don't have an app account
      }])
      .select('*, listings(title, designation)')
      .single();
      
    if (insertError) {
      setWalkInError(insertError.message);
      setSubmittingWalkIn(false);
      return;
    }
    
    // Update local state
    setReservations([newReservation, ...reservations]);
    setShowWalkInModal(false);
    resetForm();
    setSubmittingWalkIn(false);
  };

  const filtered = reservations.filter(r => {
    if (filter === 'Active') return r.status === 'active';
    if (filter === 'Completed') return r.status === 'completed';
    if (filter === 'Pending Payment') return r.status === 'pending';
    return true;
  });

  const getLeaseBadge = (checkoutDate) => {
    if (!checkoutDate) return null;
    const now = new Date().getTime();
    const end = new Date(checkoutDate).getTime();
    const endOfDay = end + (24 * 60 * 60 * 1000) - 1; 
    const diffMs = endOfDay - now;
    
    if (diffMs < 0) {
      return <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold', display: 'inline-block', marginTop: '4px', border: '1px solid var(--danger)' }}>⚠️ Expired</div>;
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
      <div style={{ background: bg, color: color, padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 'bold', display: 'inline-block', marginTop: '4px', border: border }}>
        {alertText} {days}d left
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h2 style={{ fontSize: '20px', margin: 0 }}>Renter Ledger</h2>
        <button onClick={handleOpenWalkIn} style={{ background: 'var(--primary-color)', color: 'white', border: 'none', padding: '8px 16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
          <Plus size={16} /> Log Walk-in
        </button>
      </div>

      <div style={{ position: 'relative', marginBottom: '16px' }}>
        <Search size={20} style={{ position: 'absolute', left: '12px', top: '10px', color: 'var(--text-secondary)' }} />
        <input type="text" placeholder="Search text here..." style={{ paddingLeft: '40px', marginTop: 0 }} />
      </div>

      <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px', marginBottom: '16px' }}>
        <span style={{ fontSize: '14px', alignSelf: 'center', color: 'var(--text-secondary)' }}>Filter:</span>
        {['All', 'Active', 'Completed', 'Pending Payment'].map(f => (
          <button 
            key={f}
            onClick={() => setFilter(f)}
            style={{
              padding: '6px 12px',
              borderRadius: '16px',
              border: `1px solid ${filter === f ? 'var(--primary-color)' : 'var(--border-color)'}`,
              background: filter === f ? 'var(--primary-color)' : 'white',
              color: filter === f ? 'white' : 'var(--text-main)',
              whiteSpace: 'nowrap',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="card" style={{ overflowX: 'auto', padding: 0 }}>
        {loading ? (
          <div style={{ padding: '24px', textAlign: 'center' }}>Loading ledger...</div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '500px' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', textAlign: 'left', background: 'var(--bg-main)' }}>
                <th style={{ padding: '16px' }}>Renter Name</th>
                <th style={{ padding: '16px' }}>Room / Type</th>
                <th style={{ padding: '16px' }}>Check-in/Date</th>
                <th style={{ padding: '16px' }}>Amount</th>
                <th style={{ padding: '16px' }}>Status</th>
                <th style={{ padding: '16px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '16px', fontWeight: '600' }}>
                    {r.renterName || 'Unknown'}
                    {!r.renterId && <span style={{ marginLeft: '8px', fontSize: '10px', background: 'var(--border-color)', color: 'var(--text-secondary)', padding: '2px 6px', borderRadius: '4px' }}>Walk-in</span>}
                  </td>
                  <td style={{ padding: '16px' }}>
                    <div style={{ fontWeight: '500' }}>{r.listings?.designation || r.listings?.title || `Space #${r.listingId}`}</div>
                    <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginTop: '2px' }}>{r.listings?.title} {r.spaceType ? `• ${r.spaceType}` : (r.listings?.spaceType ? `• ${r.listings.spaceType}` : '')}</div>
                  </td>
                  <td style={{ padding: '16px' }}>
                    <div>In: {r.checkIn || 'N/A'}</div>
                    {r.checkoutDate && <div style={{ color: 'var(--text-secondary)', fontSize: '11px', marginTop: '2px' }}>Out: {r.checkoutDate}</div>}
                    {r.status === 'active' && r.checkoutDate && getLeaseBadge(r.checkoutDate)}
                  </td>
                  <td style={{ padding: '16px', fontWeight: 'bold' }}>
                    {r.currency || '$'}{Number(r.amount).toFixed(2)}
                  </td>
                  <td style={{ padding: '16px' }}>
                    <span className={`status-badge status-${r.status}`}>
                      {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                    </span>
                  </td>
                  <td style={{ padding: '16px' }}>
                    {r.status === 'pending' && (
                      <button onClick={() => handleMarkAsPaid(r.id)} style={{ marginRight: '12px', cursor: 'pointer', background: 'none', border: 'none', color: 'var(--success)' }} title="Mark as Paid">
                        <CheckCircle size={16} />
                      </button>
                    )}
                    {r.status === 'active' && (
                      <button onClick={() => setShowLeaseFor(r)} style={{ marginRight: '12px', cursor: 'pointer', background: 'none', border: 'none', color: 'var(--primary-color)' }} title="View Contract">
                        <FileText size={16} />
                      </button>
                    )}
                    <button onClick={() => handleEdit(r)} style={{ marginRight: '12px', cursor: 'pointer', background: 'none', border: 'none', color: 'var(--primary-color)' }} title="Edit"><Edit size={16} /></button>
                    <button onClick={() => handleDelete(r.id)} style={{ cursor: 'pointer', background: 'none', border: 'none', color: 'var(--danger)' }} title="Delete"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="6" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>No records found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Walk-in Modal */}
      {showWalkInModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100, padding: '16px' }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '24px', position: 'relative', margin: 0 }}>
            <button 
              onClick={() => { setShowWalkInModal(false); resetForm(); }}
              style={{ position: 'absolute', top: '16px', right: '16px', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>
            
            <h2 style={{ marginBottom: '8px', fontSize: '20px' }}>{editReservationId ? 'Edit Ledger Entry' : 'Log Manual Walk-in'}</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
              {editReservationId ? 'Update the details for this walk-in entry.' : 'Instantly book an available space for a guest who handed you cash.'}
            </p>
            
            {walkInError && <div style={{ color: 'var(--danger)', fontSize: '13px', marginBottom: '16px' }}>{walkInError}</div>}
            
            <form onSubmit={submitWalkIn} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '4px', display: 'block' }}>Available BedSpace</label>
                <input 
                  type="text" 
                  name="customSpaceName" 
                  value={walkInForm.customSpaceName} 
                  onChange={handleWalkInChange} 
                  placeholder="Type bedspace available (e.g. Room 4 Bunk 2)" 
                  required 
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '4px', display: 'block' }}>Guest Name</label>
                <input type="text" name="renterName" value={walkInForm.renterName} onChange={handleWalkInChange} placeholder="e.g. John Doe (Walk-in)" required />
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '4px', display: 'block' }}>Space Type</label>
                  <select name="spaceType" value={walkInForm.spaceType} onChange={handleWalkInChange} required style={{ width: '100%', marginBottom: walkInForm.spaceType === 'Other' ? '8px' : '0' }}>
                    <option value="BedSpace">BedSpace</option>
                    <option value="Single Bedroom">Single Bedroom</option>
                    <option value="Single Bedroom SC">Single Bedroom SC</option>
                    <option value="Chamber & Hall">Chamber & Hall</option>
                    <option value="Flat">Flat</option>
                    <option value="Other">Other (Type custom)</option>
                  </select>
                  {walkInForm.spaceType === 'Other' && (
                    <input type="text" name="customSpaceType" value={walkInForm.customSpaceType} onChange={handleWalkInChange} placeholder="Enter space type" required style={{ width: '100%' }} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '4px', display: 'block' }}>Currency</label>
                  <select name="currency" value={walkInForm.currency} onChange={handleWalkInChange} required style={{ width: '100%' }}>
                    <option value="$">USD ($)</option>
                    <option value="€">EUR (€)</option>
                    <option value="£">GBP (£)</option>
                    <option value="₵">GHS (₵)</option>
                    <option value="₦">NGN (₦)</option>
                    <option value="د.إ">AED (د.إ)</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '4px', display: 'block' }}>Amount Collected (Cash)</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontWeight: 'bold' }}>{walkInForm.currency}</span>
                  <input type="number" name="amount" value={walkInForm.amount} onChange={handleWalkInChange} placeholder="0.00" style={{ paddingLeft: '28px' }} required />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '16px' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '4px', display: 'block' }}>Check-in Date</label>
                  <input type="date" name="checkIn" value={walkInForm.checkIn} onChange={handleWalkInChange} style={{ width: '100%' }} required />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '4px', display: 'block' }}>Checkout Date</label>
                  <input type="date" name="checkoutDate" value={walkInForm.checkoutDate} onChange={handleWalkInChange} style={{ width: '100%' }} required />
                </div>
              </div>

              <button type="submit" className="btn" disabled={submittingWalkIn} style={{ marginTop: '8px' }}>
                {submittingWalkIn ? 'Processing...' : (editReservationId ? 'Update Entry' : 'Confirm Cash & Book Space')}
              </button>
            </form>
          </div>
        </div>
      )}

      {showLeaseFor && (
        <LeaseAgreementModal 
          reservation={showLeaseFor} 
          owner={user} 
          onClose={() => setShowLeaseFor(null)} 
        />
      )}
    </div>
  );
};

export default RenterLedger;
