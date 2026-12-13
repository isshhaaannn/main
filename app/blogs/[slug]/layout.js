import { blogPosts, getBlogBySlug } from "@/lib/blogData";

// Only these articles exist; any other address is a real 404.
export const dynamicParams = false;
export function generateStaticParams() {
  return blogPosts.filter((b) => b?.slug).map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const blog = getBlogBySlug(slug);

  if (!blog) {
    return {
      title: "Blog Post Not Found",
    };
  }

  return {
    alternates: { canonical: `/blogs/${blog.slug}` },
    title: blog.title,
    description: blog.excerpt,
    keywords: blog.tags,
    openGraph: {
      title: blog.title,
      description: blog.excerpt,
      url: `https://www.vrikshvalley.com/blogs/${blog.slug}`,
      images: [
        {
          url: blog.image,
          width: 1200,
          height: 630,
          alt: blog.title,
        },
      ],
      type: "article",
      publishedTime: blog.date,
      authors: [blog.author],
    },
  };
}

export default function BlogPostLayout({ children }) {
  return children;
}
