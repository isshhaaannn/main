'use client';

// Split out so the animation player and its data only download when a loader
// is actually on screen (see TheLoader).
import Lottie from 'lottie-react';
import leavesAnimation from '@/public/leaves.json';

export default function LeavesAnimation() {
  return <Lottie animationData={leavesAnimation} loop style={{ width: 200, height: 200 }} />;
}
