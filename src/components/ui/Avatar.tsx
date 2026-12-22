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
