import { supabase } from '@/lib/supabase';
import { AUTH_MODE, DEMO_EMAIL_DOMAIN, DEMO_OTP, OTP_REQUIRED } from '@/lib/appConfig';

const formatPhone = (phone: string) => (
  phone.startsWith('+')
    ? phone
    : `+91${phone}`
);

// Demo mode needs no SMS provider: each phone number is backed by a Supabase user,
// so row level security applies exactly as it would with a real OTP.
const demoSignIn = async (phone: string) => {
  const credentials = { email: `${phone}@${DEMO_EMAIL_DOMAIN}`, password: DEMO_OTP };

  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (!error) return;

  // First visit for this number, or first visit since the nightly reset.
  const { data, error: signUpError } = await supabase.auth.signUp(credentials);
  if (signUpError) throw new Error(signUpError.message);
  if (!data.session) throw new Error('Turn off "Confirm email" in Supabase to use demo sign-in.');
};

export const authService = {
  isDemoMode: () => AUTH_MODE === 'demo',
  // A real SMS OTP can never be skipped; VITE_REQUIRE_OTP only affects the demo.
  isOtpRequired: () => AUTH_MODE === 'real' || OTP_REQUIRED,

  formatPhone,

  sendOtp: async (phone: string) => {
    if (AUTH_MODE === 'demo') {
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
      if (OTP_REQUIRED && otp !== DEMO_OTP) {
        throw new Error('Invalid demo OTP');
      }
      await demoSignIn(phone);
      return { success: true };
    }

    const { error } = await supabase.auth.verifyOtp({
      phone: formatPhone(phone),
      token: otp,
      type: 'sms',
    });

    if (error) throw new Error(error.message);
    return { success: true };
  },

  getSession: async () => {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw new Error(error.message);
    return data.session;
  },

  // Signs out this browser only: visitors share the demo accounts.
  signOut: async () => {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw new Error(error.message);
  },
};
