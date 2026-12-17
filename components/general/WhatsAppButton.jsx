'use client';

import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { siWhatsapp } from 'simple-icons';
import { track } from '@/lib/track';
import '@/styles/whatsappButton.scss';

export default function WhatsAppButton() {
  const pathname = usePathname();
  const message = 'Hello! I am interested in your plants.';
  
  // Only on the home page. Vercel calls it '/index' when it refreshes the saved copy; without that
  // name the button is missing from the HTML and React rebuilds the whole page on arrival.
  if (pathname !== '/' && pathname !== '/index') return null;
  
  const openWhatsApp = () => {
    const url = `https://wa.me/+919204745612?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    track('whatsapp_chat', { page: '/' });
  };

  return (
    <motion.button
      className="whatsapp-float"
      onClick={openWhatsApp}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ 
        delay: 1,
        type: "spring",
        stiffness: 260,
        damping: 20 
      }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      aria-label="Contact us on WhatsApp"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
        <path d={siWhatsapp.path} />
      </svg>
      <span className="pulse-ring"></span>
    </motion.button>
  );
}
