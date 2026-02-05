import { supabase } from '@/lib/supabase';

const AUTH_MODE = import.meta.env.VITE_AUTH_MODE; // demo | real
const DEMO_OTP = '111111';

export const authService = {
  sendOtp: async (phone: string) => {
    if (AUTH_MODE === 'demo') {
      console.log('[DEMO MODE] OTP is:', DEMO_OTP);
      return { success: true };
    }

    const formattedPhone = phone.startsWith('+')
      ? phone
      : `+91${phone}`;

    const { error } = await supabase.auth.signInWithOtp({
      phone: formattedPhone,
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

    const formattedPhone = phone.startsWith('+')
      ? phone
      : `+91${phone}`;

    const { error, data } = await supabase.auth.verifyOtp({
      phone: formattedPhone,
      token: otp,
      type: 'sms',
    });

    if (error) throw new Error(error.message);
    if (data?.session) {
      await supabase.auth.setSession(data.session);
    }
    return { success: true, session: data.session };
  },
};
