import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthLayout from './components/AuthLayout';
import GoogleAuthButton from './components/GoogleAuthButton';
import FeedbackModal from '../../components/ui/FeedbackModal';
import { authApi, type AuthResponse } from '../../config/api/auth.api';
import { getRoleHomePath } from '../../context/AuthContext';
import { useAuth } from '../../hooks/useAuth';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

/** Sign-in page supporting email/password login, Google Sign-In, and email MFA verification. */
const LoginPage = () => {
  const navigate = useNavigate();
  const { saveSession } = useAuth();

  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill('')
  );
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [resendTimer, setResendTimer] = useState(0);

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const completeLoginNavigation = useCallback(
    (auth: AuthResponse) => {
      saveSession(auth);
      if (auth.role === 'STUDENT' && !auth.profileCompleted) {
        navigate('/complete-profile', { replace: true });
        return;
      }
      navigate(getRoleHomePath(auth.role), { replace: true });
    },
    [navigate, saveSession]
  );

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await authApi.login({ email: email.trim(), password });
      const data = res.data;
      if (!data) throw new Error('Invalid server response.');

      if (data.mfaRequired) {
        setOtpDigits(Array(OTP_LENGTH).fill(''));
        setResendTimer(RESEND_COOLDOWN_SECONDS);
        setStep('mfa');
        setTimeout(() => otpRefs.current[0]?.focus(), 50);
        return;
      }

      completeLoginNavigation(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);

    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setOtpDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    otpRefs.current[focusIdx]?.focus();
  };

  const handleResendMfa = async () => {
    if (resendTimer > 0 || isLoading) return;
    setError('');
    setIsLoading(true);
    try {
      await authApi.resendMfa(email.trim());
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setResendTimer(RESEND_COOLDOWN_SECONDS);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to resend verification code.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyMfa = async (e: FormEvent) => {
    e.preventDefault();
    const code = otpDigits.join('');
    if (code.length < OTP_LENGTH) {
      setError('Please enter all 6 digits of your verification code.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const res = await authApi.verifyMfa({
        email: email.trim(),
        code,
      });
      const data = res.data;
      if (!data) throw new Error('Invalid server response.');

      completeLoginNavigation(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Invalid verification code.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      setError('');
      setIsLoading(true);
      try {
        const res = await authApi.googleAuth(idToken);
        const data = res.data;
        if (!data) throw new Error('Invalid server response.');

        completeLoginNavigation(data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Google Sign-In failed.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [completeLoginNavigation]
  );

  const isMfa = step === 'mfa';

  return (
    <AuthLayout
      title={isMfa ? 'Email Verification' : undefined}
      subtitle={
        isMfa
          ? `We sent a 6-digit verification code to ${email}`
          : 'Enter your credentials to access your account.'
      }
      maxWidthClass={isMfa ? 'max-w-[440px]' : 'max-w-[410px]'}
      backLabel={isMfa ? 'Back to Sign In' : 'Back to Home'}
      onBack={
        isMfa
          ? () => {
              setError('');
              setOtpDigits(Array(OTP_LENGTH).fill(''));
              setStep('credentials');
            }
          : undefined
      }
    >
      {!isMfa ? (
        <form onSubmit={handleLoginSubmit} className="space-y-3">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-slate-700 mb-1"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
              className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60 transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                className="w-full pl-3.5 pr-10 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2 px-4 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>

          <GoogleAuthButton
            label="Continue with Google"
            disabled={isLoading}
            onCredential={handleGoogleCredential}
            onError={setError}
          />

          <p className="text-center text-xs sm:text-sm text-slate-500 pt-1">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-primary hover:underline"
            >
              Create Account
            </Link>
          </p>
        </form>
      ) : (
        <form onSubmit={handleVerifyMfa} className="space-y-5">
          <div className="grid grid-cols-6 gap-2.5">
            {otpDigits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  otpRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                disabled={isLoading}
                onChange={(e) => handleOtpChange(index, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(index, e)}
                onPaste={handleOtpPaste}
                aria-label={`Verification digit ${index + 1}`}
                className="w-full h-12 text-center text-lg font-bold bg-slate-50 border border-slate-300 rounded-xl text-slate-900 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 transition-all"
              />
            ))}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors"
          >
            {isLoading ? 'Verifying...' : 'Verify & Sign In'}
          </button>

          <div className="text-center text-xs text-slate-500">
            Didn&apos;t receive the code?{' '}
            {resendTimer > 0 ? (
              <span className="font-semibold text-slate-400">
                Resend in {resendTimer}s
              </span>
            ) : (
              <button
                type="button"
                disabled={isLoading}
                onClick={handleResendMfa}
                className="font-semibold text-primary hover:underline disabled:opacity-50"
              >
                Resend Code
              </button>
            )}
          </div>
        </form>
      )}
      <FeedbackModal
        open={Boolean(error)}
        variant="error"
        title={isMfa ? 'Verification Failed' : 'Sign In Failed'}
        message={error}
        confirmLabel="Dismiss"
        onClose={() => setError('')}
      />
    </AuthLayout>
  );
};

export default LoginPage;
