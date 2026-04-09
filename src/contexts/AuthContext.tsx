import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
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

interface ProfileRecord {
  id: string;
  name: string;
  phone: string;
  role: User['role'];
  created_at: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
export const USER_STORAGE_KEY = 'orderly_hub_user';
const LEGACY_USER_STORAGE_KEY = 'orderflow_user';

const fetchUserByPhone = async (phone: string): Promise<ProfileRecord | null> => {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('phone', phone)
    .single();

  if (error) return null;
  return data;
};

const buildUser = (profile: ProfileRecord): User => ({
  id: profile.id,
  name: profile.name,
  phone: profile.phone,
  role: profile.role,
  createdAt: profile.created_at,
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const persistUser = useCallback((nextUser: User | null) => {
    setUser(nextUser);

    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
      return;
    }

    localStorage.removeItem(USER_STORAGE_KEY);
  }, []);

  const bootstrapDemoUser = useCallback(() => {
    const stored = localStorage.getItem(USER_STORAGE_KEY) || localStorage.getItem(LEGACY_USER_STORAGE_KEY);

    if (!stored) {
      persistUser(null);
      return;
    }

    try {
      const parsedUser = JSON.parse(stored);
      localStorage.removeItem(LEGACY_USER_STORAGE_KEY);
      persistUser(parsedUser);
    } catch {
      persistUser(null);
    }
  }, [persistUser]);

  const syncUserFromSession = useCallback(async () => {
    const session = await authService.getSession();

    if (!session?.user?.phone) {
      persistUser(null);
      return;
    }

    const normalizedPhone = session.user.phone.replace(/^\+91/, '');
    const profile = await fetchUserByPhone(normalizedPhone);

    if (!profile) {
      persistUser(null);
      return;
    }

    persistUser(buildUser(profile));
  }, [persistUser]);

  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        if (authService.isDemoMode()) {
          if (isMounted) {
            bootstrapDemoUser();
          }
          return;
        }

        await syncUserFromSession();
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void initializeAuth();

    if (authService.isDemoMode()) {
      return () => {
        isMounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void syncUserFromSession();
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [bootstrapDemoUser, syncUserFromSession]);

  const login = useCallback(async (phone: string, otp: string) => {
    setIsLoading(true);

    try {
      await authService.verifyOtp(phone, otp);

      const profile = await fetchUserByPhone(phone);

      if (!profile) {
        setIsLoading(false);
        return { success: false, needsSignup: true };
      }

      persistUser(buildUser(profile));

      setIsLoading(false);
      return { success: true };

    } catch (err: unknown) {
      setIsLoading(false);
      const message = err instanceof Error ? err.message : 'Login failed';
      return { success: false, error: message };
    }
  }, [persistUser]);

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

    persistUser(buildUser(created));
    setIsLoading(false);
    return { success: true };
  }, [persistUser]);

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

    persistUser(updatedUser);
    return { success: true };
  }, [persistUser, user]);

  const logout = useCallback(() => {
    persistUser(null);

    if (!authService.isDemoMode()) {
      void authService.signOut();
    }
  }, [persistUser]);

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
