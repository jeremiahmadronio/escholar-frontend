import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthLayout from './components/AuthLayout';
import PasswordStrengthIndicator from './components/PasswordStrengthIndicator';
import FeedbackModal, {
  type FeedbackVariant,
} from '../../components/ui/FeedbackModal';
import {
  isStrongPassword,
  STRONG_PASSWORD_ERROR,
} from '../../utils/passwordValidation';
import { authApi } from '../../config/api/auth.api';

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 30;

const inputClass =
  'w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60 transition-all';

interface ModalState {
  open: boolean;
  variant: FeedbackVariant;
  title: string;
  message: string;
  confirmLabel?: string;
  redirectToLogin?: boolean;
}

/** Password recovery flow for requesting an email OTP, verifying it, and setting a new password. */
const ForgotPasswordPage = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState<'email' | 'verify' | 'password'>('email');
  const [email, setEmail] = useState('');

  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill('')
  );
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [resendTimer, setResendTimer] = useState(0);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modal, setModal] = useState<ModalState>({
    open: false,
    variant: 'error',
    title: '',
    message: '',
  });

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = window.setInterval(() => {
      setResendTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendTimer]);

  const showErrorModal = (title: string, message: string) => {
    setModal({
      open: true,
      variant: 'error',
      title,
      message,
      confirmLabel: 'Dismiss',
    });
  };

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      showErrorModal('Missing Email', 'Please enter your registered email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.forgotPassword(trimmed);
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setResendTimer(RESEND_COOLDOWN_SECONDS);
      setStep('verify');
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      showErrorModal(
        'Unable to Send Code',
        err instanceof Error ? err.message : 'Please check your email and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendCode = async () => {
    if (resendTimer > 0 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setOtpDigits(Array(OTP_LENGTH).fill(''));
      setResendTimer(RESEND_COOLDOWN_SECONDS);
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      showErrorModal(
        'Resend Failed',
        err instanceof Error ? err.message : 'Unable to resend verification code.'
      );
    } finally {
      setIsSubmitting(false);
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
    otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerifyCode = async (e: FormEvent) => {
    e.preventDefault();
    const code = otpDigits.join('');
    if (code.length < OTP_LENGTH) {
      showErrorModal(
        'Incomplete Code',
        'Please enter all 6 digits of your verification code.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.verifyResetCode({ email: email.trim(), code });
      setStep('password');
    } catch (err) {
      showErrorModal(
        'Verification Failed',
        err instanceof Error ? err.message : 'Invalid verification code.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();

    if (!isStrongPassword(newPassword)) {
      showErrorModal('Weak Password', STRONG_PASSWORD_ERROR);
      return;
    }
    if (newPassword !== confirmPassword) {
      showErrorModal('Password Mismatch', 'Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.resetPassword({
        email: email.trim(),
        code: otpDigits.join(''),
        newPassword,
      });

      setModal({
        open: true,
        variant: 'success',
        title: 'Password Updated',
        message:
          'Your password has been successfully changed. You can now sign in with your new password.',
        confirmLabel: 'Sign In',
        redirectToLogin: true,
      });
    } catch (err) {
      showErrorModal(
        'Reset Failed',
        err instanceof Error ? err.message : 'Unable to update your password.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const title =
    step === 'email'
      ? 'Forgot Password'
      : step === 'verify'
        ? 'Verification Code'
        : 'Change Password';

  const subtitle =
    step === 'email'
      ? 'Enter your registered email address to receive a 6-digit verification code.'
      : step === 'verify'
        ? `Enter the 6-digit code sent to ${email}`
        : 'Create a strong new password for your account.';

  const backLabel = step === 'email' ? 'Back to Sign In' : 'Back';

  const handleBack = () => {
    if (step === 'email') {
      navigate('/login');
    } else if (step === 'verify') {
      setStep('email');
    } else {
      setStep('verify');
    }
  };

  return (
    <>
      <AuthLayout
        title={title}
        subtitle={subtitle}
        maxWidthClass={step === 'verify' ? 'max-w-[440px]' : 'max-w-[410px]'}
        backLabel={backLabel}
        onBack={handleBack}
      >
        {step === 'email' && (
          <form onSubmit={handleRequestCode} className="space-y-4">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isSubmitting}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? 'Sending code...' : 'Send Verification Code'}
            </button>
          </form>
        )}

        {step === 'verify' && (
          <form onSubmit={handleVerifyCode} className="space-y-4">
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
                  disabled={isSubmitting}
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
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors"
            >
              {isSubmitting ? 'Verifying...' : 'Verify Code'}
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
                  disabled={isSubmitting}
                  onClick={handleResendCode}
                  className="font-semibold text-primary hover:underline disabled:opacity-50"
                >
                  Resend Code
                </button>
              )}
            </div>
          </form>
        )}

        {step === 'password' && (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  disabled={isSubmitting}
                  className={`${inputClass} pr-10`}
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
              <PasswordStrengthIndicator password={newPassword} />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Confirm New Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  id="confirm-new-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={isSubmitting}
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? 'Hide password' : 'Show password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={16} />
                  ) : (
                    <Eye size={16} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors mt-1"
            >
              {isSubmitting ? 'Updating password...' : 'Change Password'}
            </button>
          </form>
        )}
      </AuthLayout>

      <FeedbackModal
        open={modal.open}
        variant={modal.variant}
        title={modal.title}
        message={modal.message}
        confirmLabel={modal.confirmLabel}
        onClose={() => {
          const shouldRedirect = modal.redirectToLogin;
          setModal((prev) => ({ ...prev, open: false }));
          if (shouldRedirect) {
            navigate('/login', { replace: true });
          }
        }}
      />
    </>
  );
};

export default ForgotPasswordPage;
