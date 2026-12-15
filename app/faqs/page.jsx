import Link from 'next/link';
import { jsonLd as toJsonLd } from "@/lib/jsonLd";
import { Stethoscope, Truck } from 'lucide-react';
import FaqExplorer from '@/components/faqs/FaqExplorer';
import WhatsAppGlyph from '@/components/general/WhatsAppGlyph';
import { FAQ_GROUPS, ALL_FAQS } from '@/lib/faqs';
import QuietHero from '@/components/flora/QuietHero';

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: ALL_FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export default function FAQs() {
  return (
    <main className="quiet fq">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLd(faqJsonLd) }} />

      <QuietHero title="Questions" subtitle="Find answers to common questions about our products and services" still="stone" index={FAQ_GROUPS.map((g) => ({ label: g.title, href: `#fq-${g.id}` }))} />

      <div className="quiet-body fq-layout">
        <FaqExplorer groups={FAQ_GROUPS} />

        <aside className="fq-aside" aria-label="More help">
          <div className="fq-help">
            <h2>Still have questions?</h2>
            <p>
              <Link href="/contact-us">Contact our plant experts</Link>
            </p>
            <a className="bracket" href="https://wa.me/919204745612" target="_blank" rel="noopener noreferrer">
              <WhatsAppGlyph size={18} /> Chat on WhatsApp
            </a>
          </div>
          <Link href="/plant-doctor" className="fq-tile">
            <Stethoscope size={22} aria-hidden="true" />
            <span>
              <strong>Plant Doctor</strong>
              <small>Something wrong with a plant? Get expert help.</small>
            </span>
          </Link>
          <Link href="/track-order" className="fq-tile">
            <Truck size={22} aria-hidden="true" />
            <span>
              <strong>Track an order</strong>
              <small>Follow your plant on its way to you.</small>
            </span>
          </Link>
        </aside>
      </div>
    </main>
  );
}
