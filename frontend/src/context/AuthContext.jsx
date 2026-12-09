import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('newslens_token'));
  const [loading, setLoading] = useState(true);

  // Check current user session on mount
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('newslens_token');
      if (storedToken) {
        try {
          const res = await api.get('/auth/profile');
          if (res.data?.success && res.data.user) {
            setUser(res.data.user);
          } else {
            logout();
          }
        } catch (err) {
          console.error('Session restore failed:', err);
          logout();
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data?.success && res.data.token) {
        localStorage.setItem('newslens_token', res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
        return { success: true, user: res.data.user };
      }
      return { success: false, message: res.data?.message || 'Login failed' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Invalid credentials. Please try again.',
      };
    }
  };

  const register = async (fullName, email, password) => {
    try {
      const res = await api.post('/auth/register', { fullName, email, password });
      if (res.data?.success && res.data.token) {
        localStorage.setItem('newslens_token', res.data.token);
        setToken(res.data.token);
        setUser(res.data.user);
        return { success: true, user: res.data.user };
      }
      return { success: false, message: res.data?.message || 'Registration failed' };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Registration failed. Please try again.',
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('newslens_token');
    setToken(null);
    setUser(null);
  };

  const forgotPassword = async (email) => {
    try {
      const res = await api.post('/auth/forgot-password', { email });
      return {
        success: !!res.data?.success,
        message: res.data?.message || 'Reset code generated.',
        resetCode: res.data?.resetCode || null,
      };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Could not process password reset request.',
      };
    }
  };

  const resetPassword = async (email, code, newPassword) => {
    try {
      const res = await api.post('/auth/reset-password', { email, code, newPassword });
      return {
        success: !!res.data?.success,
        message: res.data?.message || 'Password updated successfully.',
      };
    } catch (err) {
      return {
        success: false,
        message: err.response?.data?.message || 'Could not reset password. Please check the code and try again.',
      };
    }
  };

  const updateProfile = async (updates) => {
    try {
      const res = await api.put('/profile', updates);
      if (res.data?.success) {
        setUser(res.data.user);
        return { success: true };
      }
      return { success: false, message: res.data?.message };
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Update failed' };
    }
  };

  const refreshUser = async () => {
    if (!token) return;
    try {
      const res = await api.get('/auth/profile');
      if (res.data?.success && res.data.user) {
        setUser(res.data.user);
      }
    } catch (e) {
      console.warn('Could not refresh profile', e);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        forgotPassword,
        resetPassword,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
