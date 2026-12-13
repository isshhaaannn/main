'use client';

import { useEffect, useRef, useState } from 'react';
import { Instagram } from 'lucide-react';

/**
 * One Instagram post, as a plain iframe (no embed.js). It is fetched once the
 * page has settled (or sooner, if the reader gets close first), and until it has
 * painted, a card of the same size stands in, so nothing pops or jumps.
 */
export default function InstagramEmbed({ url, caption = 'View this post on Instagram' }) {
  const box = useRef(null);
  const frame = useRef(null);
  const [near, setNear] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [height, setHeight] = useState(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: '2500px 0px' }
    );
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  // Fetch it quietly a few seconds after load, unless the visitor is saving data.
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    let timer;
    let idle;
    const later = () => {
      timer = setTimeout(() => {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(() => setNear(true), { timeout: 2000 });
        else setNear(true);
      }, 3000);
    };
    if (document.readyState === 'complete') later();
    else window.addEventListener('load', later, { once: true });
    return () => {
      window.removeEventListener('load', later);
      clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, []);

  // Instagram tells the parent page how tall the post is.
  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== 'https://www.instagram.com' || event.source !== frame.current?.contentWindow) return;
      try {
        const data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (data?.type === 'MEASURE' && data.details?.height > 200) setHeight(Math.ceil(data.details.height));
      } catch {
        // not a message we understand
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  return (
    <div className="ig-embed" ref={box} style={height ? { height } : undefined}>
      {!loaded && (
        <a className="ig-embed__placeholder" href={url} target="_blank" rel="noopener noreferrer">
          <span className="ig-embed__head">
            <Instagram size={22} aria-hidden="true" />
            vrikshvalley
          </span>
          <span className="ig-embed__photo">
            <span className="img-shimmer" />
          </span>
          <span className="ig-embed__foot">{caption}</span>
        </a>
      )}
      {near && (
        <iframe
          ref={frame}
          className={loaded ? 'is-loaded' : ''}
          src={`${url}embed/captioned/`}
          title="Vriksh Valley on Instagram"
          scrolling="no"
          onLoad={() => setLoaded(true)}
        />
      )}
    </div>
  );
}
