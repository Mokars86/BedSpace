import React, { useState, useEffect } from 'react';

const SplashScreen = ({ children }) => {
  const [showSplash, setShowSplash] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // Show splash for 2 seconds, then trigger fade out
    const timer1 = setTimeout(() => {
      setFadeOut(true);
    }, 2000);

    // After fade out animation (0.5s), remove splash entirely
    const timer2 = setTimeout(() => {
      setShowSplash(false);
    }, 2500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  if (!showSplash) {
    return children;
  }

  return (
    <>
      {/* Background container that fades out */}
      <div style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'var(--primary-color)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        opacity: fadeOut ? 0 : 1,
        transition: 'opacity 0.5s ease-out'
      }}>
        <img src="/splash-icon.png" alt="BedSpace Logo" style={{
          width: '160px',
          height: '160px',
          borderRadius: '32px',
          marginBottom: '24px',
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
        }} />
        <h1 style={{ color: 'white', fontSize: '32px', fontWeight: 'bold' }}>BedSpace</h1>
      </div>
      
      {/* We render children behind the splash so they mount immediately but are hidden */}
      <div style={{ visibility: fadeOut ? 'visible' : 'hidden' }}>
        {children}
      </div>
    </>
  );
};

export default SplashScreen;
