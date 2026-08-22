import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('odoo_hrms_token'));
  const [loading, setLoading] = useState(true);

  // Initialize and verify profile on load
  useEffect(() => {
    async function loadUser() {
      if (token) {
        try {
          const res = await api.get('/auth/me');
          if (res.success && res.data.user) {
            setUser(res.data.user);
          } else {
            logout();
          }
        } catch (err) {
          console.warn('Session check failed, logging out:', err.message);
          logout();
        }
      }
      setLoading(false);
    }
    loadUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.success && res.data.token) {
      localStorage.setItem('odoo_hrms_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
    throw new Error(res.message || 'Login failed');
  };

  const register = async (userData) => {
    const res = await api.post('/auth/register', userData);
    if (res.success && res.data.token) {
      localStorage.setItem('odoo_hrms_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return res.data.user;
    }
    throw new Error(res.message || 'Registration failed');
  };

  const logout = () => {
    localStorage.removeItem('odoo_hrms_token');
    setToken(null);
    setUser(null);
  };

  // Quick switch role helper (for hackathon judges / testing)
  const quickSwitchRole = async (targetRole) => {
    const roleEmailMap = {
      ADMIN: 'admin@odoo-hrms.local',
      HR: 'hr@odoo-hrms.local',
      MANAGER: 'manager@odoo-hrms.local',
      EMPLOYEE: 'employee@odoo-hrms.local'
    };

    const email = roleEmailMap[targetRole] || 'admin@odoo-hrms.local';
    return await login(email, 'Password123!');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, quickSwitchRole, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
