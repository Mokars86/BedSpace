import React from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, BookOpen, Megaphone, User, Search, FileText, MessageCircle, ArrowLeft } from 'lucide-react';

const Header = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const mainPaths = ['/owner/dashboard', '/owner/ledger', '/owner/ads', '/renter/browse', '/renter/dashboard', '/messages'];
  const isMainTab = mainPaths.includes(location.pathname) || location.pathname === '/';

  return (
    <div className="header">
      <div className="header-logo" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {!isMainTab && (
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', color: 'var(--text-main)', padding: '0', marginRight: '4px' }}>
            <ArrowLeft size={20} />
          </button>
        )}
        <img src="/favicon.png" alt="Logo" style={{ width: '32px', height: '32px', borderRadius: '8px' }} />
        BedSpace
      </div>
      <img 
        src={user?.avatar || "https://i.pravatar.cc/150"} 
        alt="Profile" 
        className="profile-pic" 
        onClick={() => {
          if (user?.role === 'owner') navigate('/owner/profile');
          else if (user?.role && user.role !== 'guest') navigate('/renter/profile');
        }}
        style={{ cursor: 'pointer' }}
      />
    </div>
  );
};

const BottomNav = () => {
  const { user } = useAuth();
  
  if (user?.role === 'owner') {
    return (
      <div className="bottom-nav">
        <NavLink to="/owner/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <LayoutDashboard size={24} />
          <span>Dashboard</span>
        </NavLink>
        <NavLink to="/owner/ledger" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <BookOpen size={24} />
          <span>Ledger</span>
        </NavLink>
        <NavLink to="/owner/ads" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <Megaphone size={24} />
          <span>Advertise</span>
        </NavLink>
        <NavLink to="/messages" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <MessageCircle size={24} />
          <span>Messages</span>
        </NavLink>
      </div>
    );
  }

  return (
    <div className="bottom-nav">
      <NavLink to="/renter/browse" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        <Search size={24} />
        <span>Browse</span>
      </NavLink>
      <NavLink to="/renter/dashboard" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
        <BookOpen size={24} />
        <span>Reservations</span>
      </NavLink>
      {user?.role !== 'guest' && (
        <NavLink to="/messages" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <MessageCircle size={24} />
          <span>Messages</span>
        </NavLink>
      )}
      {user?.role === 'guest' ? (
        <a href="/" onClick={() => localStorage.removeItem('bedspace_user')} className="nav-item" style={{ cursor: 'pointer' }}>
          <User size={24} />
          <span>Login</span>
        </a>
      ) : (
        <NavLink to="/renter/profile" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <User size={24} />
          <span>Profile</span>
        </NavLink>
      )}
    </div>
  );
};

const Layout = ({ children }) => {
  return (
    <div className="app-container">
      <Header />
      <div className="content">
        {children}
      </div>
      <BottomNav />
    </div>
  );
};

export default Layout;
