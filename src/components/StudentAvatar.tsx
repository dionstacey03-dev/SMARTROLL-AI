import React, {useEffect, useState} from 'react';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

interface StudentAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: AvatarSize;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'h-9 w-9 rounded-xl text-xs shadow-[3px_4px_10px_rgba(109,40,217,0.2),inset_1px_1px_2px_rgba(255,255,255,0.3)]',
  md: 'h-10 w-10 rounded-2xl text-xs shadow-[4px_6px_14px_rgba(109,40,217,0.24),inset_1px_1px_2px_rgba(255,255,255,0.32)]',
  lg: 'h-13 w-13 rounded-2xl text-base shadow-[6px_8px_18px_rgba(109,40,217,0.3),inset_2px_2px_4px_rgba(255,255,255,0.35)]',
  xl: 'h-20 w-20 rounded-[22px] text-xl shadow-[8px_10px_22px_rgba(109,40,217,0.28),inset_2px_2px_4px_rgba(255,255,255,0.35)]',
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  return parts
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function StudentAvatar({
  name,
  avatarUrl,
  size = 'md',
  className = '',
}: StudentAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={`${name} profile photo`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 object-cover bg-violet-100 dark:bg-violet-950/60 ${className}`}
      />
    );
  }

  return (
    <div
      className={`flex ${sizeClass} shrink-0 items-center justify-center bg-gradient-to-br from-violet-500 to-purple-700 font-display font-bold text-white ${className}`}
      aria-hidden="true"
    >
      {getInitials(name)}
    </div>
  );
}
