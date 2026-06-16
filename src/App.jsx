import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { applyNativeTheme } from './utils/theme';
import { App as CapacitorApp } from '@capacitor/app';

// Pages
import Login from './pages/Login';
import RegisterOwner from './pages/RegisterOwner';
import RegisterRenter from './pages/RegisterRenter';
import OwnerDashboard from './pages/owner/OwnerDashboard';
import RenterLedger from './pages/owner/RenterLedger';
import MyAds from './pages/owner/MyAds';
import NewAd from './pages/owner/NewAd';
import BrowseAds from './pages/renter/BrowseAds';
import ReservationConfirm from './pages/renter/ReservationConfirm';
import RenterDashboard from './pages/renter/RenterDashboard';
import UserProfile from './pages/UserProfile'; // Shared
import MessagesList from './pages/shared/MessagesList'; // Shared
import ChatRoom from './pages/shared/ChatRoom'; // Shared

// Layout
import Layout from './components/Layout';
import SplashScreen from './components/SplashScreen';

const ProtectedRoute = ({ children, allowedRole, allowedRoles }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" />;
  
  const roles = allowedRoles || [allowedRole];
  if (!roles.includes(user.role)) {
    return <Navigate to={user.role === 'owner' ? '/owner/dashboard' : '/renter/browse'} />;
  }
  return <Layout>{children}</Layout>;
};

const AppRoutes = () => {
  const { user } = useAuth();
  
  useEffect(() => {
    // Add real expirations check via edge function or server cron later
  }, []);

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to={user.role === 'owner' ? '/owner/dashboard' : '/renter/browse'} /> : <Login />} />
      <Route path="/register/owner" element={user ? <Navigate to="/owner/dashboard" /> : <RegisterOwner />} />
      <Route path="/register/renter" element={user ? <Navigate to="/renter/browse" /> : <RegisterRenter />} />
      
      {/* Owner Routes */}
      <Route path="/owner/dashboard" element={<ProtectedRoute allowedRole="owner"><OwnerDashboard /></ProtectedRoute>} />
      <Route path="/owner/ledger" element={<ProtectedRoute allowedRole="owner"><RenterLedger /></ProtectedRoute>} />
      <Route path="/owner/ads" element={<ProtectedRoute allowedRole="owner"><MyAds /></ProtectedRoute>} />
      <Route path="/owner/ads/new" element={<ProtectedRoute allowedRole="owner"><NewAd /></ProtectedRoute>} />
      <Route path="/owner/ads/edit/:id" element={<ProtectedRoute allowedRole="owner"><NewAd /></ProtectedRoute>} />
      <Route path="/owner/profile" element={<ProtectedRoute allowedRole="owner"><UserProfile /></ProtectedRoute>} />

      {/* Renter & Guest Routes */}
      <Route path="/renter/browse" element={<ProtectedRoute allowedRoles={['renter', 'guest']}><BrowseAds /></ProtectedRoute>} />
      <Route path="/renter/reservation/:id" element={<ProtectedRoute allowedRoles={['renter', 'guest']}><ReservationConfirm /></ProtectedRoute>} />
      <Route path="/renter/dashboard" element={<ProtectedRoute allowedRole="renter"><RenterDashboard /></ProtectedRoute>} />
      <Route path="/renter/profile" element={<ProtectedRoute allowedRole="renter"><UserProfile /></ProtectedRoute>} />

      {/* Shared Routes */}
      <Route path="/messages" element={<ProtectedRoute allowedRoles={['owner', 'renter']}><MessagesList /></ProtectedRoute>} />
      <Route path="/messages/:reservationId" element={<ProtectedRoute allowedRoles={['owner', 'renter']}><ChatRoom /></ProtectedRoute>} />
    </Routes>
  );
};

function App() {
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    applyNativeTheme(savedTheme);

    // Hardware back button for Android
    CapacitorApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) {
        window.history.back();
      } else {
        CapacitorApp.exitApp();
      }
    });

    return () => {
      CapacitorApp.removeAllListeners();
    };
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <SplashScreen>
          <AppRoutes />
        </SplashScreen>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
