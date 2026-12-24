export const APP_NAME = 'Orderly Hub';
export const APP_SLUG = 'orderly-hub';
export const APP_DESCRIPTION =
  'Orderly Hub helps teams manage products, customers, and order workflows from one streamlined dashboard.';

export const DEVELOPER_NAME = 'Karan Joshi';
export const DEVELOPER_EMAIL = 'karanakdm@gmail.com';
export const DEVELOPER_PHONE_DISPLAY = '+91 86687 97575';
export const DEVELOPER_WHATSAPP_URL = 'https://wa.me/918668797575';
export const DEVELOPER_PORTFOLIO_URL = 'https://thekaranjoshi.github.io/';

export const ADDRESS_REQUIRED = import.meta.env.VITE_REQUIRE_ADDRESS !== 'false';

// The demo works out of the box: sign-in shows an OTP screen with a fixed code.
export const AUTH_MODE = import.meta.env.VITE_AUTH_MODE === 'real' ? 'real' : 'demo';
export const OTP_REQUIRED = import.meta.env.VITE_REQUIRE_OTP !== 'false';
export const DEMO_OTP = '111111';
// Demo accounts are Supabase users with an address on this domain. Keep in step with supabase/setup.sql.
export const DEMO_EMAIL_DOMAIN = 'demo.orderlyhub.app';

export const DEMO_ACCOUNTS = [
  { role: 'Admin', phone: '1000000001' },
  { role: 'Employee', phone: '1000000002' },
  { role: 'Customer', phone: '1000000003' },
] as const;
