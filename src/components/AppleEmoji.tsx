import { useState } from 'react';
import { getAppleEmojiUrl, getEmojiCodepoints, isEmojiToken } from '../utils/appleEmoji';

interface AppleEmojiProps {
  emoji: string;
  size?: number;
  className?: string;
}

/**
 * Renders a crisp Apple/iOS-style emoji PNG via emoji-datasource-apple on all platforms,
 * falling back cleanly to native text if offline or if the token is a plain symbol.
 */
export function AppleEmoji({ emoji, size = 18, className = '' }: AppleEmojiProps) {
  const [mode, setMode] = useState<'exact' | 'stripped' | 'fallback'>('exact');

  if (!isEmojiToken(emoji) || mode === 'fallback') {
    return <span className={className}>{emoji}</span>;
  }

  const stripFe0f = mode === 'stripped';
  const src = getAppleEmojiUrl(emoji, stripFe0f);

  return (
    <img
      src={src}
      alt={emoji}
      width={size}
      height={size}
      draggable={false}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (mode === 'exact') {
          const exact = getEmojiCodepoints(emoji, false);
          const stripped = getEmojiCodepoints(emoji, true);
          if (stripped && stripped !== exact) {
            setMode('stripped');
            return;
          }
        }
        setMode('fallback');
      }}
      className={`inline-block shrink-0 select-none object-contain align-middle ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
