'use client';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  siFacebook, 
  siInstagram, 
  siX, 
  siYoutube,
  siPinterest,
  siThreads,
} from 'simple-icons';
import '@/styles/footer.scss';
import { useState } from 'react';
import { showErrorToast, showSuccessToast } from '@/lib/toastHelpers';

export default function Footer() {
  const [openSections, setOpenSections] = useState([]);
  const [subscribing, setSubscribing] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = new FormData(form).get('email');
    setSubscribing(true);
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error?.message || 'Could not subscribe. Please try again.');
      showSuccessToast("You're subscribed. Welcome to the valley!");
      form.reset();
    } catch (err) {
      showErrorToast(err.message);
    } finally {
      setSubscribing(false);
    }
  };

  const toggleSection = (key) => {
    setOpenSections((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const fadeUpVariants = {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <footer className="footer">
      <div className="footer-container">
        <motion.div 
          className="footer-section"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={fadeUpVariants}
          transition={{ duration: 0.6 }}
        >
          <div className="section-head">
            <h3>About</h3>
            <button
              type="button"
              className="section-toggle"
              aria-expanded={openSections.includes('about')}
              aria-controls="footer-about-body"
              onClick={() => toggleSection('about')}
              aria-label="Toggle About"
            >
              <svg className="toggle-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
          <div id="footer-about-body" className={`section-body ${openSections.includes('about') ? 'open' : ''}`}>
            <ul>
              <li><Link href="/about-us">About Us</Link></li>
              <li><Link href="/our-story">Our Story</Link></li>
              <li><Link href="/terms-of-services">Terms of Services</Link></li>
              <li><Link href="/privacy-policy">Privacy Policy</Link></li>
              <li><Link href="/contact-us">Contact Us</Link></li>
              <li><Link href="/cancellation-refund">Cancellation & Refund Policy</Link></li>
            </ul>
          </div>
        </motion.div>

        <motion.div 
          className="footer-section"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={fadeUpVariants}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <div className="section-head">
            <h3>Customer Care</h3>
            <button
              type="button"
              className="section-toggle"
              aria-expanded={openSections.includes('care')}
              aria-controls="footer-care-body"
              onClick={() => toggleSection('care')}
              aria-label="Toggle Customer Care"
            >
              <svg className="toggle-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
          <div id="footer-care-body" className={`section-body ${openSections.includes('care') ? 'open' : ''}`}>
            <ul>
              <li><Link href="/track-order">Track Order</Link></li>
              <li><Link href="/faqs">FAQs</Link></li>
              <li><Link href="/shipping-policies">Shipping Policies</Link></li>
              <li><Link href="/terms-conditions">Terms and Conditions</Link></li>
            </ul>
          </div>
        </motion.div>

        <motion.div 
          className="footer-section"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={fadeUpVariants}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="section-head">
            <h3>Get in Touch</h3>
            <button
              type="button"
              className="section-toggle"
              aria-expanded={openSections.includes('contact')}
              aria-controls="footer-contact-body"
              onClick={() => toggleSection('contact')}
              aria-label="Toggle Get in Touch"
            >
              <svg className="toggle-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
          <div id="footer-contact-body" className={`section-body ${openSections.includes('contact') ? 'open' : ''}`}>
            <ul>
              <li><a href="tel:+919204745612">Call: +91 92047 45612</a></li>
              <li><a href="mailto:contact@vrikshvalley.com">Email: contact@vrikshvalley.com</a></li>
              <li><a href="https://wa.me/919204745612" target="_blank">WhatsApp: +91 92047 45612</a></li>
            </ul>
          </div>
        </motion.div>

        <motion.div 
          className="footer-section newsletter"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          variants={fadeUpVariants}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          <h3>Sign up for Newsletter</h3>
          <form onSubmit={handleSubscribe}>
            <input type="email" name="email" placeholder="Enter your email" required autoComplete="email" />
            <button type="submit" disabled={subscribing}>{subscribing ? "Subscribing..." : "Subscribe"}</button>
          </form>
          <div className="social-icons">
            <a href="http://www.facebook.com/people/Vriksh-Valley/61569081213347/" aria-label="Facebook">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d={siFacebook.path} />
              </svg>
            </a>
            <a href="http://www.instagram.com/vrikshvalley/" aria-label="Instagram">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d={siInstagram.path} />
              </svg>
            </a>
            <a href="http://x.com/VrikshValley" aria-label="X (Twitter)">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d={siX.path} />
              </svg>
            </a>
            <a href="https://youtube.com/@vrikshvalley?si=Bb5SIkCKUsj7u7s8" aria-label="YouTube">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d={siYoutube.path} />
              </svg>
            </a>
            <a href="https://in.pinterest.com/vrikshvalley/" aria-label="Pinterest">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d={siPinterest.path} />
              </svg>
            </a>
            <a href="https://www.threads.com/@vrikshvalley" aria-label="Threads">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d={siThreads.path} />
              </svg>
            </a>
          </div>
        </motion.div>
      </div>

      <motion.div 
        className="footer-bottom"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        variants={fadeUpVariants}
        transition={{ duration: 0.6, delay: 0.4 }}
      >
        <p>© {new Date().getFullYear()} Vriksh Valley. All rights reserved.</p>
        <p>Run and managed by Vryks Studios</p>
      </motion.div>
    </footer>
  );
}
