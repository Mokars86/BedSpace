import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../supabase';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        fetchProfile(session.user);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        fetchProfile(session.user);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (authUser) => {
    // Fetch additional profile data (like role) from public.profiles if it exists
    const { data, error } = await supabase.from('profiles').select('*').eq('id', authUser.id).single();
    
    if (data) {
      setUser({ ...authUser, ...data });
    } else {
      // Profile missing (e.g. if the database trigger failed or wasn't set up). Let's create it.
      const role = authUser.user_metadata?.role || 'renter';
      const name = authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User';
      const phone = authUser.user_metadata?.phone || '';
      const avatar = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}`;
      
      const newProfile = { id: authUser.id, role, name, phone, avatar };

      // Attempt to insert the missing profile
      const { data: insertedData, error: insertError } = await supabase
        .from('profiles')
        .insert([newProfile])
        .select()
        .single();

      if (insertedData && !insertError) {
        setUser({ ...authUser, ...insertedData });
      } else {
        // Fallback if insert fails
        setUser({ ...authUser, ...newProfile });
      }
    }
    setLoading(false);
  };

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const register = async (email, password, metadata) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata
      }
    });
    if (error) throw error;
    return data;
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading, refreshProfile }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
