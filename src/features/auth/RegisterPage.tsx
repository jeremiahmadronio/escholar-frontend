import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthLayout from './components/AuthLayout';
import GoogleAuthButton from './components/GoogleAuthButton';
import PasswordStrengthIndicator from './components/PasswordStrengthIndicator';
import {
  isStrongPassword,
  STRONG_PASSWORD_ERROR,
} from '../../utils/passwordValidation';
import { authApi } from '../../config/api/auth.api';
import { getRoleHomePath } from '../../context/AuthContext';
import { useAuth } from '../../hooks/useAuth';

const LIMITS = {
  NAME: 50,
  SUFFIX: 10,
  EMAIL: 100,
  PASSWORD: 64,
} as const;

const inputClass =
  'w-full px-3 py-1.5 text-sm bg-slate-50 border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60 transition-all';

/** Student registration page with live email availability check and Google Sign-In. */
const RegisterPage = () => {
  const navigate = useNavigate();
  const { saveSession } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [middleName, setMiddleName] = useState('');
  const [suffix, setSuffix] = useState('');
  const [age, setAge] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [emailStatus, setEmailStatus] = useState<
    'idle' | 'checking' | 'available' | 'taken'
  >('idle');

  useEffect(() => {
    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailStatus('idle');
      return;
    }

    let cancelled = false;
    setEmailStatus('checking');
    const timer = window.setTimeout(async () => {
      try {
        const res = await authApi.checkEmail(trimmed);
        if (!cancelled) {
          setEmailStatus(res.data?.available ? 'available' : 'taken');
        }
      } catch {
        if (!cancelled) setEmailStatus('idle');
      }
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [email]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (emailStatus === 'taken') {
      setError('This email is already in use. Please use a different email.');
      return;
    }

    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 15 || parsedAge > 60) {
      setError('Please enter a valid age (15–60).');
      return;
    }

    if (!isStrongPassword(password)) {
      setError(STRONG_PASSWORD_ERROR);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await authApi.registerStudent({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        middleName: middleName.trim() || undefined,
        email: email.trim(),
        password,
      });

      if (!res.data) throw new Error('Invalid server response.');

      saveSession(res.data);
      navigate('/complete-profile', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create account.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      setError('');
      setIsSubmitting(true);
      try {
        const res = await authApi.googleAuth(idToken);
        const data = res.data;
        if (!data) throw new Error('Invalid server response.');

        saveSession(data);
        if (data.role === 'STUDENT' && !data.profileCompleted) {
          navigate('/complete-profile', { replace: true });
        } else {
          navigate(getRoleHomePath(data.role), { replace: true });
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Google Sign-Up failed.'
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [navigate, saveSession]
  );

  return (
    <AuthLayout
      subtitle="Create your student account to start applying for scholarships."
      maxWidthClass="max-w-[540px]"
    >
      {error && (
        <div className="mb-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                First Name <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {firstName.length}/{LIMITS.NAME}
              </span>
            </div>
            <input
              type="text"
              placeholder="Juan"
              maxLength={LIMITS.NAME}
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
              disabled={isSubmitting}
              className={inputClass}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Last Name <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {lastName.length}/{LIMITS.NAME}
              </span>
            </div>
            <input
              type="text"
              placeholder="Dela Cruz"
              maxLength={LIMITS.NAME}
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
              disabled={isSubmitting}
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
          <div className="col-span-2 sm:col-span-5">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Middle Name{' '}
                <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {middleName.length}/{LIMITS.NAME}
              </span>
            </div>
            <input
              type="text"
              placeholder="Santos"
              maxLength={LIMITS.NAME}
              value={middleName}
              onChange={(e) => setMiddleName(e.target.value)}
              disabled={isSubmitting}
              className={inputClass}
            />
          </div>

          <div className="col-span-1 sm:col-span-4">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">
                Suffix{' '}
                <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {suffix.length}/{LIMITS.SUFFIX}
              </span>
            </div>
            <input
              type="text"
              placeholder="Jr., III"
              maxLength={LIMITS.SUFFIX}
              value={suffix}
              onChange={(e) => setSuffix(e.target.value)}
              disabled={isSubmitting}
              className={inputClass}
            />
          </div>

          <div className="col-span-1 sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Age <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={2}
              placeholder="19"
              value={age}
              onChange={(e) => setAge(e.target.value.replace(/\D/g, ''))}
              required
              disabled={isSubmitting}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-medium text-slate-700">
              Email Address <span className="text-red-500">*</span>
            </label>
            <span className="text-[11px] text-slate-400">
              {email.length}/{LIMITS.EMAIL}
            </span>
          </div>
          <input
            type="email"
            placeholder="you@example.com"
            maxLength={LIMITS.EMAIL}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isSubmitting}
            className={`${inputClass} ${
              emailStatus === 'taken'
                ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
                : ''
            }`}
          />
          {emailStatus === 'taken' && (
            <p className="mt-1 text-[11px] text-red-600">
              This email is already in use.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Min. 8 characters"
                maxLength={LIMITS.PASSWORD}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isSubmitting}
                className={`${inputClass} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter password"
                maxLength={LIMITS.PASSWORD}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isSubmitting}
                className={`${inputClass} pr-9`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? 'Hide password' : 'Show password'
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>
        </div>

        <PasswordStrengthIndicator password={password} />

        <button
          type="submit"
          disabled={isSubmitting || emailStatus === 'taken'}
          className="w-full py-2 px-4 text-sm font-semibold text-white bg-primary rounded-lg hover:bg-primary-hover disabled:opacity-60 transition-colors mt-1"
        >
          {isSubmitting ? 'Creating account...' : 'Continue Setup'}
        </button>

        <GoogleAuthButton
          label="Continue with Google"
          disabled={isSubmitting}
          onCredential={handleGoogleCredential}
          onError={setError}
        />

        <p className="text-center text-xs text-slate-500 pt-0.5">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-primary hover:underline"
          >
            Sign In
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
};

export default RegisterPage;
