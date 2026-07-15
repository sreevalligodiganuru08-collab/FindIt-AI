import React, { useEffect, useState } from 'react';
import { authApi } from '../utils/api';
import { AuthContext } from './AuthContextValue';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const toUserState = (data) => ({
    _id: data._id,
    username: data.username,
    email: data.email,
    avatar: data.avatar,
    phone: data.phone,
    bio: data.bio,
    role: data.role,
    trustScore: data.trustScore,
    rewardsEarned: data.rewardsEarned,
    notificationPreferences: data.notificationPreferences,
  });

  // Check login status on mount
  useEffect(() => {
    const checkLoginStatus = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await authApi.getProfile();
          if (res.success) {
            setUser(toUserState(res.data));
          } else {
            localStorage.removeItem('token');
            setUser(null);
          }
        } catch (error) {
          console.error('Failed to load profile on mount:', error.message);
          localStorage.removeItem('token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    checkLoginStatus();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const res = await authApi.login({ email, password });
      if (res.success && res.data.token) {
        localStorage.setItem('token', res.data.token);
        setUser(toUserState(res.data));
        return { success: true };
      }
      return { success: false, message: 'Login failed' };
    } catch (error) {
      return { success: false, message: error.message || 'Invalid credentials' };
    } finally {
      setLoading(false);
    }
  };

  const register = async (username, email, password, avatar, phone) => {
    setLoading(true);
    try {
      const res = await authApi.register({ username, email, password, avatar, phone });
      if (res.success && res.data.token) {
        localStorage.setItem('token', res.data.token);
        setUser(toUserState(res.data));
        return { success: true };
      }
      return { success: false, message: 'Registration failed' };
    } catch (error) {
      return { success: false, message: error.message || 'Registration failed' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    try {
      const res = await authApi.updateProfile(profileData);
      if (res.success) {
        setUser(toUserState(res.data));
        if (res.data.token) {
          localStorage.setItem('token', res.data.token);
        }
        return { success: true };
      }
      return { success: false, message: 'Update failed' };
    } catch (error) {
      return { success: false, message: error.message };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};
