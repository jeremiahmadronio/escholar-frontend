import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Logo from '../../../components/ui/Logo';
import authBgImg from '../../../assets/login-bg.webp';

interface AuthLayoutProps {
  title?: string;
  subtitle?: string;
  maxWidthClass?: string;
  backLabel?: string;
  onBack?: () => void;
  children: ReactNode;
}

/** Split-screen layout wrapper used across login, registration, and password reset pages. */
const AuthLayout = ({
  title,
  subtitle,
  maxWidthClass = 'max-w-[420px]',
  backLabel = 'Back to Home',
  onBack,
  children,
}: AuthLayoutProps) => {
  const navigate = useNavigate();

  return (
    <div
      className="min-h-screen w-full flex flex-col items-center justify-center px-4 py-4 text-slate-900 font-sans bg-cover bg-center bg-fixed bg-no-repeat"
      style={{
        backgroundImage: `linear-gradient(135deg, rgba(15, 23, 42, 0.56) 0%, rgba(15, 23, 42, 0.72) 100%), url(${authBgImg})`,
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white rounded-2xl shadow-[0_24px_48px_-12px_rgba(0,0,0,0.4)] p-6 sm:p-7`}
      >
        <div className="flex justify-center mb-3">
          <Logo size="normal" onClick={() => navigate('/')} />
        </div>

        {(title || subtitle) && (
          <div className="text-center mb-5">
            {title && (
              <h1 className="text-lg font-bold text-slate-900 tracking-tight mb-1">
                {title}
              </h1>
            )}
            {subtitle && (
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
        )}

        {children}

        <div className="mt-4 pt-3.5 border-t border-slate-100 text-center">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="text-xs font-medium text-slate-500 hover:text-primary transition-colors"
            >
              &larr; {backLabel}
            </button>
          ) : (
            <Link
              to="/"
              className="text-xs font-medium text-slate-400 hover:text-primary transition-colors"
            >
              &larr; {backLabel}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
