import { StatusBar, Style } from '@capacitor/status-bar';
import { NavigationBar } from '@capgo/capacitor-navigation-bar';

export const applyNativeTheme = async (theme) => {
  try {
    const isDark = theme === 'dark';
    
    // Set Top Status Bar Color
    await StatusBar.setBackgroundColor({ color: isDark ? '#1e293b' : '#ffffff' });
    await StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light });
    
    // Set Bottom Navigation Bar Color
    await NavigationBar.setNavigationBarColor({ color: isDark ? '#1e293b' : '#ffffff', darkButtons: !isDark });
  } catch (e) {
    // Fails silently when running in standard web browser instead of Android
    console.log('Capacitor native plugins not active:', e.message);
  }
};
