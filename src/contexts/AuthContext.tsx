import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { User } from '@/types';
import { authService } from '@/services/authService';
import { supabase } from '@/lib/supabase';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (phone: string, otp: string) => Promise<{ success: boolean; error?: string; needsSignup?: boolean }>;
  signup: (data: SignupData) => Promise<{ success: boolean; error?: string }>;
  updateProfile: (data: { name: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

interface SignupData {
  name: string;
  phone: string;
  address?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const fetchUserByPhone = async (phone: string) => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('phone', phone)
    .single();

  if (error) return null;
  return data;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('orderflow_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (phone: string, otp: string) => {
    setIsLoading(true);

    try {
      // 1. Verify OTP (mock for now)
      await authService.verifyOtp(phone, otp);

      // 2. Find user (still mock for now)
      const profile = await fetchUserByPhone(phone);

      if (!profile) {
        setIsLoading(false);
        return { success: false, needsSignup: true };
      }

      const dbUser: User = {
        id: profile.id,
        name: profile.name,
        phone: profile.phone,
        role: profile.role,
        createdAt: profile.created_at,
      };

      setUser(dbUser);
      localStorage.setItem('orderflow_user', JSON.stringify(dbUser));

      setIsLoading(false);
      return { success: true };

    } catch (err: unknown) {
      setIsLoading(false);
      const message = err instanceof Error ? err.message : 'Login failed';
      return { success: false, error: message };
    }
  }, []);

  const signup = useCallback(async (data: SignupData) => {
    setIsLoading(true);

    const { error, data: created } = await supabase
      .from('profiles')
      .insert({
        name: data.name,
        phone: data.phone,
        role: 'customer',
      })
      .select()
      .single();

    if (error) {
      setIsLoading(false);
      return { success: false, error: error.message };
    }

    const newUser: User = {
      id: created.id,
      name: created.name,
      phone: created.phone,
      role: created.role,
      createdAt: created.created_at,
    };

    setUser(newUser);
    localStorage.setItem('orderflow_user', JSON.stringify(newUser));
    setIsLoading(false);
    return { success: true };
  }, []);

  const updateProfile = useCallback(async (data: { name: string }) => {
    if (!user) {
      return { success: false, error: 'Not authenticated' };
    }

    const trimmedName = data.name.trim();
    if (!trimmedName) {
      return { success: false, error: 'Name is required' };
    }

    const { error } = await supabase
      .from('profiles')
      .update({ name: trimmedName })
      .eq('id', user.id);

    if (error) {
      return { success: false, error: error.message };
    }

    const updatedUser: User = {
      ...user,
      name: trimmedName,
    };

    setUser(updatedUser);
    localStorage.setItem('orderflow_user', JSON.stringify(updatedUser));
    return { success: true };
  }, [user]);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('orderflow_user');
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, signup, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
