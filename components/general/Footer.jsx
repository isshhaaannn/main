'use client';
import Link from 'next/link';
import { useState } from 'react';
import { siFacebook, siInstagram, siX, siYoutube, siPinterest, siThreads } from 'simple-icons';
import { showErrorToast, showSuccessToast } from '@/lib/toastHelpers';
import '@/styles/flora/footer.scss';

const COLUMNS = [
  {
    title: 'The nursery',
    links: [
      ['Our Story', '/our-story'],
      ['Plant Doctor', '/plant-doctor'],
      ['Journal', '/blogs'],
      ['Contact Us', '/contact-us'],
    ],
  },
  {
    title: 'Orders',
    links: [
      ['Track Order', '/track-order'],
      ['FAQs', '/faqs'],
      ['Shipping Policies', '/shipping-policies'],
      ['Cancellation & Refund Policy', '/cancellation-refund'],
    ],
  },
  {
    title: 'Terms',
    links: [
      ['Terms of Services', '/terms-of-services'],
      ['Terms and Conditions', '/terms-conditions'],
      ['Privacy Policy', '/privacy-policy'],
    ],
  },
];

const SOCIAL = [
  ['Instagram', 'http://www.instagram.com/vrikshvalley/', siInstagram],
  ['Facebook', 'http://www.facebook.com/people/Vriksh-Valley/61569081213347/', siFacebook],
  ['YouTube', 'https://youtube.com/@vrikshvalley?si=Bb5SIkCKUsj7u7s8', siYoutube],
  ['Pinterest', 'https://in.pinterest.com/vrikshvalley/', siPinterest],
  ['Threads', 'https://www.threads.com/@vrikshvalley', siThreads],
  ['X', 'http://x.com/VrikshValley', siX],
];

export default function Footer() {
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

  return (
    <footer className="colophon">
      <div className="colophon__top">
        <form className="colophon__letters" onSubmit={handleSubscribe}>
          <h2 className="colophon__title">Letters from the nursery</h2>
          <p className="colophon__note">New arrivals, seasonal care and the odd offer. Once or twice a month.</p>
          <div className="colophon__field">
            <label htmlFor="footer-email" className="sr-only">Email address</label>
            <input id="footer-email" name="email" type="email" required autoComplete="email" placeholder="Your email address" />
            <button type="submit" disabled={subscribing}>{subscribing ? 'Signing up…' : 'Sign up'}</button>
          </div>
        </form>

        <nav className="colophon__index" aria-label="Footer">
          {COLUMNS.map((col) => (
            <div key={col.title} className="colophon__col">
              <h3>{col.title}</h3>
              <ul>
                {col.links.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="colophon__col">
            <h3>Get in touch</h3>
            <ul>
              <li><a href="tel:+919204745612">+91 92047 45612</a></li>
              <li><a href="https://wa.me/919204745612" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
              <li><a href="mailto:contact@vrikshvalley.com">contact@vrikshvalley.com</a></li>
              <li><a href="https://wa.me/919204745612?text=I%20am%20interested%20in%20bulk%20orders" target="_blank" rel="noopener noreferrer">Corporate orders</a></li>
            </ul>
          </div>
        </nav>
      </div>

      <div className="colophon__base">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="colophon__logo" src="/big-logo-nav.webp" alt="Vriksh Valley" width={204} height={40} />
        <ul className="colophon__social">
          {SOCIAL.map(([name, href, icon]) => (
            <li key={name}>
              <a href={href} target="_blank" rel="noopener noreferrer" aria-label={name}>
                <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                  <path d={icon.path} fill="currentColor" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
        <p className="colophon__small">
          © {new Date().getFullYear()} Vriksh Valley. All rights reserved. Run and managed by Vryks Studios.
        </p>
      </div>
    </footer>
  );
}
