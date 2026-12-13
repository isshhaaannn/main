'use client';

import { usePathname } from 'next/navigation';

// "Tree" in the languages of India, ending on our own name.
const WORDS = [
  { text: 'वृक्ष' },
  { text: 'বৃক্ষ' },
  { text: 'ବୃକ୍ଷ' },
  { text: 'وڻ', rtl: true },
  { text: 'વૃક્ષ' },
  { text: 'ಮರ' },
  { text: 'చెట్టు' },
  { text: 'மரம்' },
  { text: 'മരം' },
  { text: 'ꯔꯨ' },
  { text: 'Vriksh', latin: true },
];

/**
 * Home page intro. The whole sequence is CSS (styles/initialLoader.scss), so it
 * starts with the first paint and stays smooth while the app is still loading.
 * The inline script in app/layout.js decides whether it plays (once per session,
 * never with reduced motion) and announces `vv:intro-done` when it is over.
 */
export default function InitialLoader() {
  const pathname = usePathname();
  if (pathname !== '/') return null;

  return (
    <div className="initialLoader">
      <div className="brandWrapper" aria-hidden="true">
        {/* the word slot is right-aligned against the centre line, so "Valley" never moves */}
        <span className="wordSlot">
          {WORDS.map((word, i) => (
            <span
              key={word.text}
              className={`introWord${word.latin ? ' is-latin' : ''}${i === WORDS.length - 1 ? ' is-last' : ''}`}
              dir={word.rtl ? 'rtl' : 'ltr'}
              style={{ '--i': i }}
            >
              {word.text}
            </span>
          ))}
        </span>
        <span className="valleyText">Valley</span>
      </div>
    </div>
  );
}
