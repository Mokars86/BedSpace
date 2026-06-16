import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { MessageCircle, ChevronRight } from 'lucide-react';

const MessagesList = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchThreads();
  }, [user?.id]);

  const fetchThreads = async () => {
    if (!user) return;
    setLoading(true);

    // Fetch reservations where the user is either the owner or renter
    const { data, error } = await supabase
      .from('reservations')
      .select(`
        *,
        listings(title, image),
        owner:profiles!ownerId(id, name, avatar),
        renter:profiles!renterId(id, name, avatar)
      `)
      .or(`ownerId.eq.${user.id},renterId.eq.${user.id}`)
      .order('timestamp', { ascending: false });

    if (!error && data) {
      setThreads(data);
    }
    setLoading(false);
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px' }} className="fade-in">Loading messages...</div>;
  }

  return (
    <div className="fade-in" style={{ paddingBottom: '20px' }}>
      <h2 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '24px', color: 'var(--text-main)' }}>
        Your Messages
      </h2>

      {threads.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-secondary)' }}>
          <MessageCircle size={48} style={{ margin: '0 auto 16px', opacity: 0.2 }} />
          <p>No conversations yet.</p>
          <p style={{ fontSize: '14px', marginTop: '8px' }}>
            {user?.role === 'owner' 
              ? 'When renters book your space, their messages will appear here.'
              : 'When you book a space, you can chat with the owner here.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {threads.map((thread) => {
            const isOwner = user.role === 'owner';
            // The other person in the chat
            const otherPerson = isOwner ? thread.renter : thread.owner;
            const listing = thread.listings;

            return (
              <div 
                key={thread.id} 
                className="card" 
                style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '16px', 
                  cursor: 'pointer',
                  margin: 0,
                  padding: '16px'
                }}
                onClick={() => navigate(`/messages/${thread.id}`)}
              >
                <img 
                  src={otherPerson?.avatar || 'https://i.pravatar.cc/150'} 
                  alt="Avatar" 
                  style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }} 
                />
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <h3 style={{ fontWeight: '700', fontSize: '16px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                      {otherPerson?.name || 'Unknown User'}
                    </h3>
                    <span className={`status-badge status-${thread.status}`} style={{ fontSize: '10px', padding: '2px 6px' }}>
                      {thread.status}
                    </span>
                  </div>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {listing?.title || 'Unknown Listing'}
                  </p>
                </div>
                <ChevronRight size={20} color="var(--text-secondary)" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MessagesList;
