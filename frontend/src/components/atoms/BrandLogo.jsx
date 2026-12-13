import { useState } from 'react';
import { cn } from '../../utils/cn.js';

// Files are served from frontend/public at the site root. `bjlogo.png` is the
// branded logo; the rest are fallbacks so the UI still renders if it's removed.
const CANDIDATES = ['/bjlogo.png', '/logo.svg', '/logo.png', '/logo.webp', '/logo.jpeg', '/logo.jpg'];

export function BrandLogo({ className, alt = 'BinaryJOB' }) {
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [exhausted, setExhausted] = useState(false);

  const handleError = () => {
    if (candidateIndex < CANDIDATES.length - 1) {
      setCandidateIndex((index) => index + 1);
    } else {
      setExhausted(true);
    }
  };

  if (exhausted) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl bg-blue-600/90 font-bold text-white shadow-[0_10px_25px_rgba(37,99,235,0.25)]',
          className
        )}
      >
        <span className="text-sm">BJ</span>
      </div>
    );
  }

  return (
    <img
      src={CANDIDATES[candidateIndex]}
      alt={alt}
      onError={handleError}
      draggable={false}
      className={cn('object-contain', className)}
    />
  );
}
