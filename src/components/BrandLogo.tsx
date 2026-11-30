import React from 'react';
import { BadgeCheck, CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSafeHttpUrl } from '../utils/formatters';

export const FanotokMark: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="shrink-0"
  >
    <rect width="36" height="36" rx="10" fill="url(#fanotok_grad)" />
    <path
      d="M13 10.5C13 9.67157 13.6716 9 14.5 9H24.5C25.3284 9 26 9.67157 26 10.5V12.5C26 13.3284 25.3284 14 24.5 14H17.5V17H22.5C23.3284 17 24 17.6716 24 18.5V20.5C24 21.3284 23.3284 22 22.5 22H17.5V25.5C17.5 26.3284 16.8284 27 16 27H14.5C13.6716 27 13 26.3284 13 25.5V10.5Z"
      fill="white"
    />
    <path d="M19.5 17.5L26 21.25L19.5 25V17.5Z" fill="#09090B" fillOpacity="0.28" />
    <defs>
      <linearGradient id="fanotok_grad" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FF3B5C" />
        <stop offset="1" stopColor="#FF7A00" />
      </linearGradient>
    </defs>
  </svg>
);

export const VerifiedBadge: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <BadgeCheck
    size={size}
    className="inline-block shrink-0 text-[#FF3B5C] fill-[#FF3B5C]/15"
    aria-label="Verified creator"
  />
);

export const UserAvatar: React.FC<{
  src?: string;
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showOnline?: boolean;
  className?: string;
}> = ({ src, name, color = '#FF3B5C', size = 'md', showOnline = false, className = '' }) => {
  const dims = {
    xs: 'w-7 h-7 text-[11px]',
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  }[size];

  const initials = name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className={`relative shrink-0 rounded-full ${dims} ${className}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          className="w-full h-full rounded-full object-cover bg-zinc-200 dark:bg-zinc-800"
        />
      ) : (
        <div
          className="w-full h-full rounded-full flex items-center justify-center font-semibold text-white"
          style={{ backgroundColor: color }}
        >
          {initials || 'F'}
        </div>
      )}
      {showOnline && (
        <span
          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#09090B]"
          title="Online"
        />
      )}
    </div>
  );
};

export const RichTextCaption: React.FC<{
  text: string;
  className?: string;
  onStopPropagation?: boolean;
}> = ({ text, className = '', onStopPropagation = true }) => {
  const { getUserByUsername, openUserProfile, openHashtagPage } = useApp();

  const tokens = text.split(/(\s+)/);

  return (
    <span className={className}>
      {tokens.map((token, idx) => {
        if (token.startsWith('#') && token.length > 1) {
          const clean = token.replace(/[^a-zA-Z0-9_#]/g, '');
          const suffix = token.slice(clean.length);
          return (
            <React.Fragment key={idx}>
              <button
                type="button"
                onClick={(e) => {
                  if (onStopPropagation) e.stopPropagation();
                  openHashtagPage(clean);
                }}
                className="font-semibold text-[#FF6B81] hover:text-[#FF3B5C] hover:underline cursor-pointer"
              >
                {clean}
              </button>
              {suffix}
            </React.Fragment>
          );
        }
        if (token.startsWith('@') && token.length > 1) {
          const clean = token.replace(/[^a-zA-Z0-9_.@]/g, '');
          const suffix = token.slice(clean.length);
          const u = getUserByUsername(clean.slice(1));
          return (
            <React.Fragment key={idx}>
              <button
                type="button"
                onClick={(e) => {
                  if (onStopPropagation) e.stopPropagation();
                  if (u) openUserProfile(u.id);
                }}
                className="font-semibold text-amber-400 hover:text-amber-300 hover:underline cursor-pointer"
              >
                {clean}
              </button>
              {suffix}
            </React.Fragment>
          );
        }
        if (token.startsWith('http://') || token.startsWith('https://')) {
          if (isSafeHttpUrl(token)) {
            return (
              <a
                key={idx}
                href={token}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (onStopPropagation) e.stopPropagation();
                }}
                className="underline text-sky-400 hover:text-sky-300 break-all"
              >
                {token}
              </a>
            );
          }
        }
        return <React.Fragment key={idx}>{token}</React.Fragment>;
      })}
    </span>
  );
};

export const ToastStack: React.FC = () => {
  const { toasts } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-zinc-900/95 dark:bg-zinc-800/95 text-white shadow-lg border border-white/10 backdrop-blur-md text-xs"
        >
          {t.variant === 'success' && <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />}
          {t.variant === 'error' && <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />}
          {t.variant === 'info' && <Info size={16} className="text-sky-400 shrink-0 mt-0.5" />}
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug">{t.title}</p>
            {t.subtitle && <p className="text-zinc-300 mt-0.5 leading-snug">{t.subtitle}</p>}
          </div>
        </div>
      ))}
    </div>
  );
};

export const ModalShell: React.FC<{
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}> = ({ title, onClose, children, maxWidth = 'max-w-md' }) => (
  <div
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
    onClick={onClose}
  >
    <div
      className={`w-full ${maxWidth} bg-white dark:bg-[#121216] text-zinc-900 dark:text-zinc-100 rounded-t-3xl sm:rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="sm:hidden w-10 h-1 bg-zinc-300 dark:bg-zinc-700 rounded-full mx-auto mt-2.5" />
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-zinc-200 dark:border-zinc-800">
        <h3 className="text-base font-semibold font-display">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>
      <div className="overflow-y-auto flex-1">{children}</div>
    </div>
  </div>
);
