import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../supabase';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeft, Send } from 'lucide-react';

const ChatRoom = () => {
  const { reservationId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [reservationInfo, setReservationInfo] = useState(null);
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchReservationAndMessages();
    
    // Subscribe to new messages
    const channel = supabase
      .channel(`room:${reservationId}`)
      .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `reservationId=eq.${reservationId}` 
        }, 
        (payload) => {
          setMessages((prev) => [...prev, payload.new]);
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [reservationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchReservationAndMessages = async () => {
    setLoading(true);
    
    // Fetch reservation info to know who we are talking to
    const { data: resData, error: resError } = await supabase
      .from('reservations')
      .select('*, owner:profiles!ownerId(id, name), renter:profiles!renterId(id, name)')
      .eq('id', reservationId)
      .single();
      
    if (resData) setReservationInfo(resData);

    // Fetch previous messages
    const { data: msgData, error: msgError } = await supabase
      .from('messages')
      .select('*')
      .eq('reservationId', reservationId)
      .order('created_at', { ascending: true });

    if (msgData) setMessages(msgData);
    
    setLoading(false);
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !reservationInfo) return;

    const isOwner = user.role === 'owner';
    const receiverId = isOwner ? reservationInfo.renterId : reservationInfo.ownerId;

    const { error } = await supabase
      .from('messages')
      .insert([
        {
          reservationId,
          senderId: user.id,
          receiverId,
          content: newMessage.trim(),
        }
      ]);

    if (!error) {
      setNewMessage('');
    } else {
      alert('Error sending message. Please try again.');
    }
  };

  const getOtherPersonName = () => {
    if (!reservationInfo) return 'Chat';
    return user.role === 'owner' ? reservationInfo.renter.name : reservationInfo.owner.name;
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px' }} className="fade-in">Loading chat...</div>;
  }

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 140px)', margin: '-20px', backgroundColor: 'var(--bg-main)' }}>
      {/* Chat Header */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '12px', 
        padding: '16px 20px', 
        background: 'var(--bg-card)', 
        borderBottom: '1px solid var(--border-color)',
        position: 'sticky',
        top: 0,
        zIndex: 10
      }}>
        <ArrowLeft size={24} style={{ cursor: 'pointer', color: 'var(--text-secondary)' }} onClick={() => navigate(-1)} />
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: '800' }}>{getOtherPersonName()}</h2>
          {reservationInfo && (
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
              Reservation: {reservationInfo.status}
            </span>
          )}
        </div>
      </div>

      {/* Messages Area */}
      <div style={{ 
        flex: 1, 
        overflowY: 'auto', 
        padding: '20px', 
        display: 'flex', 
        flexDirection: 'column',
        gap: '4px'
      }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-secondary)', marginTop: '40px' }}>
            <p>Start the conversation.</p>
            <p style={{ fontSize: '12px', marginTop: '4px' }}>Discuss details about the reservation.</p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMe = msg.senderId === user.id;
            return (
              <div 
                key={idx} 
                className={`chat-bubble ${isMe ? 'chat-sent' : 'chat-received'}`}
              >
                {msg.content}
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form 
        onSubmit={sendMessage}
        style={{ 
          padding: '16px 20px', 
          background: 'var(--bg-card)', 
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          gap: '12px',
          position: 'sticky',
          bottom: 0
        }}
      >
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type a message..."
          style={{ margin: 0, borderRadius: '24px', padding: '12px 20px', flex: 1 }}
        />
        <button 
          type="submit" 
          disabled={!newMessage.trim()}
          style={{ 
            background: newMessage.trim() ? 'var(--primary-color)' : 'var(--border-color)', 
            color: 'white', 
            border: 'none', 
            borderRadius: '50%', 
            width: '44px', 
            height: '44px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            cursor: newMessage.trim() ? 'pointer' : 'not-allowed',
            transition: 'background 0.2s'
          }}
        >
          <Send size={18} style={{ marginLeft: '-2px', marginBottom: '-2px' }} />
        </button>
      </form>
    </div>
  );
};

export default ChatRoom;
