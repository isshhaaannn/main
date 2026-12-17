'use client';
import { useEffect } from 'react';
import Script from 'next/script';
import { GA_ID, track } from '@/lib/track';

/**
 * Google Analytics 4. Its script loads only when NEXT_PUBLIC_GA_ID is set; GA counts page views
 * itself. Every plain link to our WhatsApp is counted here, wherever it is.
 */
export default function Analytics() {
  useEffect(() => {
    const onClick = (e) => {
      if (e.target.closest?.('a[href*="wa.me/"]')) track('whatsapp_chat', { page: window.location.pathname });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  if (!GA_ID) return null;
  return (
    <>
      <Script id="ga-start" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)});`}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`} strategy="afterInteractive" />
    </>
  );
}
