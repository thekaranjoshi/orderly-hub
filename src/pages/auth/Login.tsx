import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Package } from 'lucide-react';
import { toast } from 'sonner';
import { authService } from '@/services/authService';
import { DEMO_ACCOUNTS, DEMO_OTP } from '@/lib/appConfig';

const Login = () => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const { login, isSubmitting } = useAuth();
  const navigate = useNavigate();

  const redirectAfterLogin = (role?: string) => {
    navigate(role === 'admin' ? '/admin' : role === 'employee' ? '/employee' : '/products');
  };

  const completeLogin = async (nextOtp?: string, nextPhone = phone) => {
    const result = await login(nextPhone, nextOtp);

    if (result.needsSignup) {
      toast.info('Phone not registered. Please complete your details.');
      navigate('/signup', { state: { phone: nextPhone } });
      return;
    }

    if (!result.success) {
      toast.error(result.error || 'Login failed');
      return;
    }

    toast.success('Welcome back!');
    redirectAfterLogin(result.role);
  };

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    void continueWithPhone(phone);
  };

  const continueWithPhone = async (nextPhone: string) => {
    try {
      if (!authService.isOtpRequired()) {
        await completeLogin(undefined, nextPhone);
        return;
      }

      await authService.sendOtp(nextPhone);
      setStep('otp');
      toast.success(authService.isDemoMode() ? `Demo mode: enter OTP ${DEMO_OTP}` : 'OTP sent to your phone');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to continue';
      toast.error(message);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await completeLogin(otp);
  };

  return (
    <div className="flex min-h-screen flex-col bg-gradient-hero">
      <header className="container py-4">
        <Link to="/" className="inline-flex items-center gap-2 text-primary-foreground transition-colors hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <Card className="w-full max-w-md animate-scale-in">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="h-12 w-12 rounded-xl bg-primary flex items-center justify-center">
                <Package className="h-6 w-6 text-primary-foreground" />
              </div>
            </div>
            <CardTitle className="text-2xl">Welcome Back</CardTitle>
            <CardDescription>
              {step === 'phone'
                ? 'Enter your phone number to continue'
                : authService.isDemoMode()
                  ? 'Enter the demo OTP (no SMS is sent)'
                  : 'Enter the OTP sent to your phone'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {step === 'phone' ? (
              <form onSubmit={handlePhoneSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    maxLength={15}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Continue
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  New customer? Enter your phone number and continue.
                </p>
                {authService.isDemoMode() && (
                  <div className="space-y-2 border-t border-border pt-4">
                    <p className="text-center text-xs text-muted-foreground">
                      Try a demo account{authService.isOtpRequired() ? ` (OTP ${DEMO_OTP})` : ''}
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {DEMO_ACCOUNTS.map((account) => (
                        <Button
                          key={account.phone}
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSubmitting}
                          onClick={() => {
                            setPhone(account.phone);
                            void continueWithPhone(account.phone);
                          }}
                        >
                          {account.role}
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp">OTP Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="Enter OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    maxLength={6}
                    className="text-center text-2xl tracking-widest"
                    required
                  />
                  {authService.isDemoMode() && authService.isOtpRequired() && (
                    <p className="text-xs text-muted-foreground text-center">
                      Demo OTP: 111111
                    </p>
                  )}
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Verify & Login
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setStep('phone')}
                >
                  Change phone number
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Login;
