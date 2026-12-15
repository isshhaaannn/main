'use client';
import Link from 'next/link';
import { 
  siInstagram, 
  siFacebook, 
  siWhatsapp, 
  siYoutube, 
  siX, 
  siPinterest 
} from 'simple-icons';
import { Sparkles } from 'lucide-react';
import QuietHero from '@/components/flora/QuietHero';

const socialLinks = [
  {
    id: 1,
    name: 'Instagram',
    iconPath: siInstagram.path,
    url: 'http://www.instagram.com/vrikshvalley/',
  },
  {
    id: 2,
    name: 'Facebook',
    iconPath: siFacebook.path,
    url: 'http://www.facebook.com/people/Vriksh-Valley/61569081213347/',
  },
  {
    id: 3,
    name: 'WhatsApp',
    iconPath: siWhatsapp.path,
    url: 'https://wa.me/+919204745612',
  },
  {
    id: 4,
    name: 'YouTube',
    iconPath: siYoutube.path,
    url: 'https://youtube.com/@vrikshvalley?si=Bb5SIkCKUsj7u7s8',
  },
  {
    id: 5,
    name: 'X',
    iconPath: siX.path,
    url: 'http://x.com/VrikshValley',
  },
  {
    id: 6,
    name: 'Pinterest',
    iconPath: siPinterest.path,
    url: 'https://in.pinterest.com/vrikshvalley/',
  },
  {
    id: 7,
    name: 'Shop Now',
    icon: Sparkles,
    url: '/',
    color: '#073b22',
    featured: true
  },
];

export default function LinkHub() {
  return (
    <main className="quiet link-hub">
      <QuietHero title="Vriksh Valley" subtitle="Your green companion" still="anthurium" index={false}>
        <ul className="link-hub__list">
          {socialLinks.map((link) => (
            <li key={link.id}>
              <Link href={link.url} {...(link.featured ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
                {link.featured ? (
                  <link.icon size={20} strokeWidth={1.4} aria-hidden="true" />
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d={link.iconPath} /></svg>
                )}
                {link.name}
              </Link>
            </li>
          ))}
        </ul>
      </QuietHero>
    </main>
  );
}
