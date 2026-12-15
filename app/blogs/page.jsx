'use client';
import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Topbar from '@/components/general/Topbar';
import Navbar from '@/components/general/Navbar';
import Footer from '@/components/general/Footer';
import WhatsAppButton from '@/components/general/WhatsAppButton';
import QuietHero from '@/components/flora/QuietHero';
import { blogPosts, getAllCategories } from '@/lib/blogData';

const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });

export default function BlogPage() {
  const [active, setActive] = useState('All');
  const posts = blogPosts.filter((b) => active === 'All' || b.category === active);

  return (
    <>
      <Topbar />
      <Navbar />
      <main className="quiet">
        <QuietHero title="Our Blogs" subtitle="Expert tips, guides, and inspiration for plant lovers" still="calathea" index={false}>
          <div className="quiet-tabs" role="group" aria-label="Filter articles">
            {['All', ...getAllCategories()].map((c) => (
              <button key={c} type="button" aria-pressed={active === c} onClick={() => setActive(c)}>{c}</button>
            ))}
          </div>
        </QuietHero>
        <div className="quiet-body">
          <ol className="quiet-posts">
            {posts.map((b) => (
              <li key={b.id}>
                <Link href={`/blogs/${b.slug}`}>
                  <span className="quiet-posts__img">
                    <Image src={b.image} alt="" fill sizes="(max-width: 800px) 100vw, 33vw" />
                  </span>
                  <span className="quiet-posts__meta">{b.category} · {day(b.date)} · {b.readTime}</span>
                  <h2>{b.title}</h2>
                  <p>{b.excerpt}</p>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
