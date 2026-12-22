import { useState } from 'react';
import { getInitials } from '../../lib/format.ts';

interface AvatarProps {
  name: string;
  src?: string;
  sizeClass?: string;
  className?: string;
}

export function Avatar({ name, src, sizeClass = 'w-9 h-9 text-xs', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover object-top shrink-0 border border-[#ddd6c7] dark:border-[#2e4339] ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} rounded-full bg-[#183a2b] dark:bg-[#244e3b] text-[#f7f5ef] font-medium flex items-center justify-center shrink-0 select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
