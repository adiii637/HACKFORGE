import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { getStoredToken, setStoredToken } from '../api/client';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Helper to decode JWT payload safely
const decodeJwt = (token) => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch full user profile from backend
  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get('/api/users/profile');
      if (res.data?.success && res.data?.user) {
        setUser((prev) => ({ ...prev, ...res.data.user }));
      }
    } catch (err) {
      console.warn('Could not fetch user profile:', err.message);
    }
  }, []);

  // Initialize user from existing stored token
  useEffect(() => {
    const initAuth = async () => {
      const stored = getStoredToken();
      if (stored) {
        const decoded = decodeJwt(stored);
        if (decoded && decoded.exp * 1000 > Date.now()) {
          setUser({
            _id: decoded.sub,
            id: decoded.sub,
            email: decoded.email,
            role: decoded.role,
          });
          setToken(stored);
          await fetchProfile();
        } else {
          // Attempt refresh
          try {
            const res = await api.post('/api/auth/refresh');
            if (res.data?.accessToken) {
              const freshToken = res.data.accessToken;
              setStoredToken(freshToken);
              setToken(freshToken);
              const freshDecoded = decodeJwt(freshToken);
              setUser({
                _id: freshDecoded.sub,
                id: freshDecoded.sub,
                role: freshDecoded.role,
              });
              await fetchProfile();
            } else {
              setStoredToken(null);
              setToken(null);
              setUser(null);
            }
          } catch {
            setStoredToken(null);
            setToken(null);
            setUser(null);
          }
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [fetchProfile]);

  const login = async (email, password) => {
    try {
      const res = await api.post('/api/auth/login', { email, password });
      const { accessToken, user: userData } = res.data;
      if (!accessToken) throw new Error('No access token returned');

      setStoredToken(accessToken);
      setToken(accessToken);

      const decoded = decodeJwt(accessToken);
      const combinedUser = {
        _id: decoded?.sub || userData?.id || userData?._id,
        id: decoded?.sub || userData?.id || userData?._id,
        role: decoded?.role || userData?.role || 'USER',
        ...userData,
      };

      setUser(combinedUser);
      toast.success(`Welcome back, ${combinedUser.name || 'Hacker'}!`);
      return { success: true, user: combinedUser };
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Login failed';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const register = async (formData) => {
    try {
      const res = await api.post('/api/auth/register', formData);
      const { accessToken, user: userData } = res.data;
      if (!accessToken) throw new Error('No access token returned');

      setStoredToken(accessToken);
      setToken(accessToken);

      const decoded = decodeJwt(accessToken);
      const combinedUser = {
        _id: decoded?.sub || userData?.id || userData?._id,
        id: decoded?.sub || userData?.id || userData?._id,
        role: decoded?.role || userData?.role || 'USER',
        ...userData,
      };

      setUser(combinedUser);
      toast.success('Registration successful! Welcome to HackForge.');
      return { success: true, user: combinedUser };
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Registration failed';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    toast.success('Logged out successfully');
  };

  const updateProfile = async (updates) => {
    try {
      const res = await api.patch('/api/users/profile', updates);
      if (res.data?.success && res.data?.user) {
        setUser((prev) => ({ ...prev, ...res.data.user }));
        toast.success('Profile updated successfully');
        return { success: true, user: res.data.user };
      }
      return { success: false };
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update profile';
      toast.error(msg);
      return { success: false, message: msg };
    }
  };

  const value = {
    token,
    user,
    loading,
    isAuthenticated: !!token && !!user,
    login,
    register,
    logout,
    updateProfile,
    fetchProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
