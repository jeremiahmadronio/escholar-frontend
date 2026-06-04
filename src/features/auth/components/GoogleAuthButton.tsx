import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: Record<string, unknown>
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

interface GoogleAuthButtonProps {
  label?: string;
  disabled?: boolean;
  onCredential: (idToken: string) => void;
  onError?: (message: string) => void;
}

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as
  | string
  | undefined;

/** Renders the Google Identity Services sign-in button and forwards the ID token. */
const GoogleAuthButton = ({
  label = 'Continue with Google',
  disabled = false,
  onCredential,
  onError,
}: GoogleAuthButtonProps) => {
  const hiddenBtnRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const tryInit = () => {
      const googleId = window.google?.accounts?.id;
      if (!googleId || !hiddenBtnRef.current || initializedRef.current) return;

      googleId.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) {
            onCredential(response.credential);
          } else {
            onError?.('Google Sign-In did not return a valid credential.');
          }
        },
      });

      googleId.renderButton(hiddenBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 320,
      });

      initializedRef.current = true;
    };

    tryInit();
    const interval = window.setInterval(() => {
      if (initializedRef.current) {
        window.clearInterval(interval);
      } else {
        tryInit();
      }
    }, 300);

    return () => window.clearInterval(interval);
  }, [onCredential, onError]);

  const handleClick = () => {
    if (!GOOGLE_CLIENT_ID) {
      onError?.('Google Client ID is not configured in .env.');
      return;
    }

    const innerBtn = hiddenBtnRef.current?.querySelector<HTMLElement>(
      'div[role="button"], button'
    );
    if (innerBtn) {
      innerBtn.click();
      return;
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
      return;
    }

    onError?.('Google Sign-In script is still loading. Please try again.');
  };

  return (
    <div className="space-y-3">
      <div className="relative flex items-center">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 shrink-0 text-[11px] font-medium uppercase tracking-wider text-slate-400">
          or
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      {/* Hidden GIS button triggered by our styled button */}
      <div ref={hiddenBtnRef} className="hidden" aria-hidden="true" />

      <button
        type="button"
        disabled={disabled}
        onClick={handleClick}
        className="w-full flex items-center justify-center gap-2.5 py-2 px-4 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:border-slate-400 disabled:opacity-60 transition-colors"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.25 14.27A7.2 7.2 0 0 1 4.88 12c0-.79.14-1.56.37-2.27v-3.1H1.25A12 12 0 0 0 0 12c0 1.94.46 3.77 1.25 5.37l4-3.1z"
          />
          <path
            fill="#EA4335"
            d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.23 0 12 0A12 12 0 0 0 1.25 6.63l4 3.1C6.2 6.88 8.86 4.76 12 4.76z"
          />
        </svg>
        <span>{label}</span>
      </button>
    </div>
  );
};

export default GoogleAuthButton;
