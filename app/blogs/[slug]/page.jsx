import Link from 'next/link';
import Image from 'next/image';
import Topbar from '@/components/general/Topbar';
import Navbar from '@/components/general/Navbar';
import Footer from '@/components/general/Footer';
import WhatsAppButton from '@/components/general/WhatsAppButton';
import Breadcrumbs from '@/components/general/Breadcrumbs';
import { getBlogBySlug, getRelatedBlogs } from '@/lib/blogData';

const day = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

export default async function BlogPost({ params }) {
  const { slug } = await params;
  const blog = getBlogBySlug(slug);

  if (!blog) {
    return (
      <>
        <Topbar />
        <Navbar />
        <main className="quiet quiet-missing">
          <h1>Article not found</h1>
          <Link href="/blogs" className="bracket">All articles</Link>
        </main>
        <Footer />
      </>
    );
  }
  const related = getRelatedBlogs(slug, 3);

  return (
    <>
      <Topbar />
      <Navbar />
      <main className="quiet">
        <article className="quiet-article">
          <Breadcrumbs items={[{ label: 'Blog', href: '/blogs' }, { label: blog.title }]} />
          <header>
            <h1>{blog.title}</h1>
            {blog.excerpt && <p>{blog.excerpt}</p>}
            <p className="quiet-article__meta">{blog.author} · {day(blog.date)} · {blog.readTime} · {blog.category}</p>
          </header>
          <div className="quiet-article__cover">
            <Image src={blog.image} alt="" fill priority sizes="100vw" />
          </div>
          <div className="quiet-article__body" dangerouslySetInnerHTML={{ __html: blog.content }} />
        </article>
        {related.length > 0 && (
          <section className="quiet-body" aria-labelledby="related-title">
            <h2 id="related-title" className="center-title">Read next</h2>
            <ol className="quiet-posts">
              {related.map((b) => (
                <li key={b.id}>
                  <Link href={`/blogs/${b.slug}`}>
                    <span className="quiet-posts__img"><Image src={b.image} alt="" fill sizes="(max-width: 800px) 100vw, 33vw" /></span>
                    <span className="quiet-posts__meta">{b.category} · {b.readTime}</span>
                    <h3>{b.title}</h3>
                  </Link>
                </li>
              ))}
            </ol>
            <p className="flora-shelf__more"><Link href="/blogs" className="bracket">All articles</Link></p>
          </section>
        )}
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}
