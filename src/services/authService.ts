import { supabase } from '@/lib/supabase';

const AUTH_MODE = import.meta.env.VITE_AUTH_MODE; // demo | real
const DEMO_OTP = '111111';
const formatPhone = (phone: string) => (
  phone.startsWith('+')
    ? phone
    : `+91${phone}`
);

export const authService = {
  isDemoMode: () => AUTH_MODE === 'demo',

  formatPhone,

  sendOtp: async (phone: string) => {
    if (AUTH_MODE === 'demo') {
      console.log('[DEMO MODE] OTP is:', DEMO_OTP);
      return { success: true };
    }

    const { error } = await supabase.auth.signInWithOtp({
      phone: formatPhone(phone),
    });

    if (error) throw new Error(error.message);
    return { success: true };
  },

  verifyOtp: async (phone: string, otp: string) => {
    if (AUTH_MODE === 'demo') {
      if (otp !== DEMO_OTP) {
        throw new Error('Invalid demo OTP');
      }
      return { success: true };
    }

    const { error, data } = await supabase.auth.verifyOtp({
      phone: formatPhone(phone),
      token: otp,
      type: 'sms',
    });

    if (error) throw new Error(error.message);
    return { success: true, session: data.session };
  },

  getSession: async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    return data.session;
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
  },
};
