import React, { useState } from 'react';
import { Shield } from 'lucide-react';

interface ResilientImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackTitle?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  fallbackTitle,
  className = '',
  ...rest
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#141414] via-[#0B0B0B] to-[#165B36]/40 text-neutral-300 p-4 text-center ${className}`}
        role="img"
        aria-label={alt || fallbackTitle || 'Imagem Robur Jiu Jitsu'}
      >
        <Shield className="h-8 w-8 text-[#238852] mb-2 opacity-80" />
        {fallbackTitle && (
          <span className="text-xs font-medium text-neutral-300 line-clamp-2">
            {fallbackTitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt || fallbackTitle || 'Imagem Robur Jiu Jitsu'}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
      {...rest}
    />
  );
};
