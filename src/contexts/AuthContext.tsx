import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { User, UserRole } from '@/types';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (phone: string, otp: string) => Promise<{ success: boolean; error?: string; needsSignup?: boolean }>;
  signup: (data: SignupData) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
}

interface SignupData {
  name: string;
  email: string;
  phone: string;
  address: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users for demo
const MOCK_USERS: User[] = [
  { id: '1', name: 'Admin User', email: 'admin@orderflow.com', phone: '1000000001', role: 'admin', createdAt: new Date().toISOString() },
  { id: '2', name: 'Employee User', email: 'employee@orderflow.com', phone: '1000000002', role: 'employee', createdAt: new Date().toISOString() },
  { id: '3', name: 'John Customer', email: 'john@example.com', phone: '1000000003', role: 'customer', createdAt: new Date().toISOString() },
];

const DEMO_OTP = '1111';

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(() => {
    const stored = localStorage.getItem('orderflow_user');
    return stored ? JSON.parse(stored) : null;
  });
  const [isLoading, setIsLoading] = useState(false);

  const login = useCallback(async (phone: string, otp: string) => {
    setIsLoading(true);
    
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const foundUser = MOCK_USERS.find(u => u.phone === phone);
    
    if (!foundUser) {
      setIsLoading(false);
      return { success: false, needsSignup: true, error: 'Phone number not registered' };
    }
    
    if (otp !== DEMO_OTP) {
      setIsLoading(false);
      return { success: false, error: 'Invalid OTP. Use 1111 for demo.' };
    }
    
    setUser(foundUser);
    localStorage.setItem('orderflow_user', JSON.stringify(foundUser));
    setIsLoading(false);
    return { success: true };
  }, []);

  const signup = useCallback(async (data: SignupData) => {
    setIsLoading(true);
    
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const existingUser = MOCK_USERS.find(u => u.phone === data.phone);
    if (existingUser) {
      setIsLoading(false);
      return { success: false, error: 'Phone number already registered' };
    }
    
    const newUser: User = {
      id: String(MOCK_USERS.length + 1),
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: 'customer',
      createdAt: new Date().toISOString(),
    };
    
    MOCK_USERS.push(newUser);
    setUser(newUser);
    localStorage.setItem('orderflow_user', JSON.stringify(newUser));
    setIsLoading(false);
    return { success: true };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem('orderflow_user');
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, signup, logout }}>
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
