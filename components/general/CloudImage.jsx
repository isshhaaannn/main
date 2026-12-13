import { cdnImage } from '@/lib/cdnImage';

/**
 * A product photo straight from Cloudinary's CDN, sized for its slot.
 *
 * It stays hidden behind a shimmer until the whole bitmap is decoded, then
 * fades in, so it never paints line by line. The listener that reveals it is in
 * app/layout.js, so this also works before React has started.
 *
 * The parent must be positioned: the shimmer fills it.
 */
export default function CloudImage({ src, alt, widths = [400, 800], priority = false, eager = false, className = '', ...rest }) {
  const url = cdnImage(src, widths[0]);
  const srcSet = url === src ? undefined : widths.map((w) => `${cdnImage(src, w)} ${w}w`).join(', ');

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src}
        {...rest}
        src={url}
        srcSet={srcSet}
        alt={alt}
        className={`img-fade ${className}`.trim()}
        loading={priority || eager ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : eager ? 'low' : undefined}
        decoding="async"
        data-fade=""
        suppressHydrationWarning
      />
      <span className="img-shimmer" aria-hidden="true" />
    </>
  );
}
