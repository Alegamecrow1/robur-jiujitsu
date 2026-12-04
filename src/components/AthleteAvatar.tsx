import React from 'react';
import { User } from 'lucide-react';

interface AthleteAvatarProps {
  src?: string;
  name: string;
  handle?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  sizeClass?: string;
  isOnline?: boolean;
  showEmeraldRing?: boolean;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const AthleteAvatar: React.FC<AthleteAvatarProps> = ({
  src,
  name,
  size = 'md',
  sizeClass,
  isOnline = false,
  showEmeraldRing = true,
  className = '',
}) => {
  const hasRealPhoto = Boolean(src && src.trim().length > 0);
  const initials = getInitials(name);

  const sizeClasses =
    sizeClass ||
    {
      xs: 'h-7 w-7 text-[10px]',
      sm: 'h-9 w-9 text-xs',
      md: 'h-11 w-11 text-sm',
      lg: 'h-16 w-16 text-lg',
      xl: 'h-22 w-22 sm:h-24 sm:w-24 text-2xl',
    }[size];

  const dotSizeClasses = {
    xs: 'h-2 w-2',
    sm: 'h-2.5 w-2.5',
    md: 'h-3 w-3',
    lg: 'h-3.5 w-3.5',
    xl: 'h-4 w-4',
  }[size];

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${sizeClasses} rounded-full overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#141414] via-[#0B0B0B] to-[#165B36]/40 text-white font-bold select-none ${
          showEmeraldRing
            ? isOnline
              ? 'robur-avatar-online-glow border-2 border-[#238852]'
              : 'border-2 border-[#238852]/80'
            : 'border border-white/20'
        }`}
      >
        {hasRealPhoto ? (
          <img
            src={src}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : initials ? (
          <span className="tracking-wider text-[#F5F5F5]">{initials}</span>
        ) : (
          <User className="h-1/2 w-1/2 text-neutral-400" />
        )}
      </div>

      {isOnline && (
        <span
          title="Online agora"
          className={`robur-dot-online-glow absolute bottom-0 right-0 ${dotSizeClasses} rounded-full ring-2 ring-[#0B0B0B]`}
        />
      )}
    </div>
  );
};
