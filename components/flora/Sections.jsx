import Image from 'next/image';
import Link from 'next/link';
import { MapPin } from 'lucide-react';
import ProductListCard from '@/components/products/ProductListCard';
import Specimen from './Specimen';
import { getRecentBlogs } from '@/lib/blogData';
import '@/styles/flora/sections.scss';

const MAPS_URL = 'https://maps.app.goo.gl/qZk8sckjVWRJtr8Q8';
const WHATSAPP_PHOTO = 'https://wa.me/919204745612?text=' + encodeURIComponent('Hi Vriksh Valley, my plant needs help. Here is a photo:');

/** A run of plates: the section title set like a flora's part title, then the ruled grid. */
export function PlateShelf({ id, title, note, href, linkLabel, products, strip = false }) {
  if (!products?.length) return null;
  return (
    <section id={id} className={`flora-shelf${strip ? ' flora-shelf--strip' : ''}`} aria-labelledby={`${id}-title`}>
      <header className="flora-shelf__head">
        <h2 id={`${id}-title`} className="center-title">{title}</h2>
        {note && <p className="flora-shelf__note">{note}</p>}
      </header>
      <div className="flora-shelf__grid">
        {products.map((p, i) => (
          <ProductListCard key={p.id || p.slug} product={p} index={i} />
        ))}
      </div>
      {href && (
        <p className="flora-shelf__more">
          <Link href={href} className="bracket">{linkLabel}</Link>
        </p>
      )}
    </section>
  );
}

/** The dark moment: a monstera in the night house, lit only by a lamp that follows the pointer. */
export function NightHouse() {
  return (
    <section className="night-house" aria-labelledby="night-title">
      <div className="night-house__inner">
        <div className="night-house__text">
          <h2 id="night-title" className="night-house__title">
            Looked after, long after it leaves us.
          </h2>
          <p className="night-house__lede">
            Every plant is checked before dispatch. If one arrives damaged, tell us within 48 hours. If it struggles
            later, send us a photo on WhatsApp, or book a video call with a certified horticulturist through Dr. Vriksh,
            our plant doctor.
          </p>
          <ul className="night-house__facts">
            <li><span>Checked</span> before it leaves the nursery</li>
            <li><span>48 hours</span> to report a damaged arrival</li>
            <li><span>Packed</span> in eco packaging</li>
          </ul>
          <div className="night-house__actions">
            <Link href="/plant-doctor" className="bracket bracket--light">Book the plant doctor</Link>
            <a href={WHATSAPP_PHOTO} target="_blank" rel="noopener noreferrer" className="night-house__text-link">
              Send a photo on WhatsApp
            </a>
          </div>
        </div>
        <figure className="night-house__plate">
          <div className="night-house__frame">
            <Specimen name="monstera" variant="night" label="Monstera deliciosa under a lamp" />
          </div>
          <figcaption>
            <span>Monstera deliciosa</span>
            <span className="night-house__tip">Move the lamp with your pointer</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Journal() {
  const posts = getRecentBlogs(3);
  if (!posts.length) return null;
  return (
    <section className="flora-journal" aria-labelledby="journal-title">
      <header className="flora-shelf__head">
        <h2 id="journal-title" className="center-title">From the journal</h2>
      </header>
      <ol className="flora-journal__list">
        {posts.map((b) => (
          <li key={b.slug}>
            <Link href={`/blogs/${b.slug}`} className="flora-journal__item">
              <span className="flora-journal__img">
                <Image src={b.image} alt="" width={720} height={480} sizes="(max-width: 860px) 92vw, 31vw" />
              </span>
              <span className="flora-journal__meta">
                {b.category} · {b.readTime}
              </span>
              <span className="flora-journal__title">{b.title}</span>
              <span className="flora-journal__by">{b.author}</span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="flora-shelf__more"><Link href="/blogs" className="bracket">All articles</Link></p>
    </section>
  );
}

export function Visit() {
  return (
    <section className="flora-visit" aria-labelledby="visit-title">
      <div className="flora-visit__place">
        <h2 id="visit-title" className="flora-visit__title">
          Vriksh Valley Garden, Dungra, Ranchi
        </h2>
        <p className="flora-visit__note">
          Come and walk the beds. So far the nursery has planted more than 1,000 trees, saved 500 litres of water and
          composted 10 kg of waste.
        </p>
        <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="bracket">
          <MapPin size={16} strokeWidth={1.5} aria-hidden="true" /> Get directions
        </a>
      </div>
      <dl className="flora-visit__hours">
        <div><dt>Monday to Saturday</dt><dd>9:00 AM to 7:00 PM</dd></div>
        <div><dt>Sunday</dt><dd>10:00 AM to 6:00 PM</dd></div>
        <div><dt>Call</dt><dd><a href="tel:+919204745612">+91 92047 45612</a></dd></div>
        <div><dt>Write</dt><dd><a href="mailto:contact@vrikshvalley.com">contact@vrikshvalley.com</a></dd></div>
      </dl>
    </section>
  );
}
