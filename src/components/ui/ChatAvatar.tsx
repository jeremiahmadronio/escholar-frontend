import { useState } from 'react';

const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'
).replace(/\/api\/?$/, '');

const resolveAvatarSrc = (rawUrl: string | null | undefined): string | null => {
  if (!rawUrl || !rawUrl.trim()) return null;
  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
    return rawUrl;
  }
  return `${API_ORIGIN}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
};

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

interface ChatAvatarProps {
  name: string;
  avatarUrl: string | null | undefined;
  isMine?: boolean;
}

/** Circular avatar for chat messages with automatic fallback to user initials. */
const ChatAvatar = ({ name, avatarUrl, isMine = false }: ChatAvatarProps) => {
  const [failed, setFailed] = useState(false);
  const src = resolveAvatarSrc(avatarUrl);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setFailed(true)}
        className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover"
      />
    );
  }

  return (
    <div
      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${
        isMine
          ? 'border-blue-200 bg-blue-50 text-primary'
          : 'border-slate-200 bg-slate-100 text-slate-700'
      }`}
    >
      {getInitials(name)}
    </div>
  );
};

export default ChatAvatar;
