import React, { createContext, useContext, useState, useCallback, ReactNode, useEffect } from 'react';
import { User } from '@/types';
import { authService } from '@/services/authService';
import { supabase } from '@/lib/supabase';
import { DEMO_OTP } from '@/lib/appConfig';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  /** True only while the saved session is being restored. */
  isLoading: boolean;
  /** True while a login or signup request is running. */
  isSubmitting: boolean;
  login: (phone: string, otp?: string) => Promise<{ success: boolean; role?: User['role']; error?: string; needsSignup?: boolean }>;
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

/** Returns the profile of the signed-in user, linking it on the first sign-in. */
const loadProfile = async (): Promise<ProfileRecord | null> => {
  const { data, error } = await supabase.rpc('claim_profile');
  if (error) throw new Error(error.message);
  return (data as ProfileRecord[] | null)?.[0] ?? null;
};

const buildUser = (profile: ProfileRecord): User => ({
  id: profile.id,
  name: profile.name,
  phone: profile.phone,
  role: profile.role,
  createdAt: profile.created_at,
});

const errorMessage = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const restoreSession = async () => {
      try {
        if (await authService.getSession()) {
          const profile = await loadProfile();
          if (!profile) await authService.signOut();
          else if (isMounted) setUser(buildUser(profile));
        }
      } catch (err) {
        // Typically a session left over from before the nightly reset.
        console.error('Could not restore the session', err);
        await authService.signOut().catch(() => undefined);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void restoreSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setUser(null);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const login = useCallback(async (phone: string, otp = '') => {
    setIsSubmitting(true);

    try {
      await authService.verifyOtp(phone, otp);
      const profile = await loadProfile();

      if (!profile) {
        return { success: false, needsSignup: true };
      }

      setUser(buildUser(profile));
      return { success: true, role: profile.role };
    } catch (err: unknown) {
      return { success: false, error: errorMessage(err, 'Login failed') };
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const signup = useCallback(async (data: SignupData) => {
    setIsSubmitting(true);

    try {
      let session = await authService.getSession();
      const signedInAsThisPhone = session?.user.email?.startsWith(`${data.phone}@`)
        || session?.user.phone?.endsWith(data.phone);

      if (!signedInAsThisPhone) {
        if (!authService.isDemoMode()) {
          return { success: false, error: 'Please verify your phone number first' };
        }
        await authService.verifyOtp(data.phone, DEMO_OTP);
        session = await authService.getSession();
      }

      if (await loadProfile()) {
        await authService.signOut();
        return { success: false, error: 'This number already has an account. Please log in.' };
      }

      const { data: created, error } = await supabase
        .from('profiles')
        .insert({
          name: data.name,
          phone: data.phone,
          role: 'customer',
          auth_user_id: session!.user.id,
        })
        .select()
        .single();

      if (error) return { success: false, error: error.message };

      if (data.address?.trim()) {
        const { error: addressError } = await supabase
          .from('addresses')
          .insert({
            user_id: created.id,
            label: 'Address',
            address_text: data.address.trim(),
            is_default: true,
          });

        if (addressError) return { success: false, error: addressError.message };
      }

      setUser(buildUser(created));
      return { success: true };
    } catch (err: unknown) {
      return { success: false, error: errorMessage(err, 'Signup failed') };
    } finally {
      setIsSubmitting(false);
    }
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

    setUser({ ...user, name: trimmedName });
    return { success: true };
  }, [user]);

  const logout = useCallback(() => {
    setUser(null);
    void authService.signOut();
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, isSubmitting, login, signup, updateProfile, logout }}>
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
