'use client';

import dynamic from 'next/dynamic';
import '@/styles/theLoader.scss';

const LeavesAnimation = dynamic(() => import('./LeavesAnimation'), {
  ssr: false,
  loading: () => <div style={{ width: 200, height: 200 }} />,
});

export default function TheLoader({ fullscreen = false }) {
  return (
    <div className={`the-loader-container ${fullscreen ? 'fullscreen' : ''}`} role="status" aria-label="Loading">
      <div className="lottie-loader">
        <LeavesAnimation />
      </div>
    </div>
  );
}
