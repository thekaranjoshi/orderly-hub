import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { USER_STORAGE_KEY } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { authService } from '@/services/authService';

const Login = () => {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (phone.length < 10) {
      toast.error('Please enter a valid phone number');
      return;
    }

    try {
      await authService.sendOtp(phone); // 👈 ADD THIS
      setStep('otp');
      toast.success('OTP sent to your phone');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to send OTP';
      toast.error(message);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await login(phone, otp);
    
    if (result.needsSignup) {
      toast.info('Phone not registered. Please sign up.');
      navigate('/signup', { state: { phone } });
      return;
    }
    
    if (!result.success) {
      toast.error(result.error || 'Login failed');
      return;
    }
    
    toast.success('Welcome back!');
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    if (stored) {
      const user = JSON.parse(stored);
      switch (user.role) {
        case 'admin':
          navigate('/admin');
          break;
        case 'employee':
          navigate('/employee');
          break;
        default:
          navigate('/products');
      }
      return;
    }

    navigate('/products');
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
                <Button type="submit" className="w-full" size="lg">
                  Continue
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  Don't have an account?{' '}
                    <Link to="/signup" className="font-medium text-primary hover:underline">
                      Sign up
                    </Link>
                </p>
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp">OTP Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="Enter 4-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    maxLength={6}
                    className="text-center text-2xl tracking-widest"
                    required
                  />
                  {authService.isDemoMode() && (
                    <p className="text-xs text-muted-foreground text-center">
                      Demo OTP: 111111
                    </p>
                  )}
                </div>
                <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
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
