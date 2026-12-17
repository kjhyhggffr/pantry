'use client';

/**
 * A product photo in a fixed 40px box, falling back to the striped
 * placeholder when there is no photo or the URL turns out to be broken
 * (Open Food Facts links do rot). Same box either way, so a failed load
 * swaps in place without the row jumping.
 *
 * Plain <img>: the files are already small thumbnails from Open Food Facts,
 * so next/image would add a resize hop for nothing.
 */

import { useState } from 'react';

export function Thumb({ src, alt }: { src?: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) return <span className="thumb thumb-empty" aria-hidden="true" />;
  return (
    <img
      className="thumb"
      src={src}
      alt={alt}
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      // The image can fail before React hydrates and attaches onError, so
      // also check once on mount: complete with no pixels means it broke.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
    />
  );
}
