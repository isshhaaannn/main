'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay } from 'swiper/modules';
import { useBreakpoint } from '@/lib/hooks/useBreakpoint';
import { getProducts } from '@/lib/services/productService';
import ProductListCard from '@/components/products/ProductListCard';
import AnimatedText from '@/components/general/AnimatedText';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import '@/styles/featuredProducts.scss';
import '@/styles/products.scss';

/**
 * One homepage product row (Featured, New Arrivals, Premium): heading, "View
 * All" and a swipeable set of cards. The section around it fades in once with
 * CSS; nothing here animates per card or follows the mouse, so scrolling past
 * stays cheap.
 *
 * `query` and `prepare` are read on the first render only.
 */
export default function ProductShelf({ eyebrow, title, href, query, prepare, slideKey }) {
  const [products, setProducts] = useState(null);
  const breakpoint = useBreakpoint();
  const perSlide = breakpoint === 'desktop' ? 4 : 2;

  useEffect(() => {
    let live = true;
    getProducts(query)
      .then(({ data }) => {
        if (live) setProducts(prepare ? (data || []).map(prepare) : data || []);
      })
      .catch((error) => {
        console.error(`Error loading ${title}:`, error);
        if (live) setProducts([]);
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slides = [];
  for (let i = 0; i < (products?.length || 0); i += perSlide) {
    slides.push(products.slice(i, i + perSlide));
  }

  return (
    <section className="featured-products">
      <div className="featured-header">
        <div className="featured-header-left">
          <p className="left cursive-subtitle">{eyebrow}</p>
          <AnimatedText as="h2" text={title} className="featured-title" delay={0.1} stagger={0.05} />
        </div>
        <Link href={href} className="view-all-link">
          View All
          <ArrowRight size={18} />
        </Link>
      </div>

      {products === null ? (
        // same shape as a row of cards, so the page does not jump when they arrive
        <div className="featured-products-slider" aria-busy="true">
          <div className="slide-grid">
            {Array.from({ length: perSlide }, (_, i) => (
              <div key={i} className="shelf-skeleton">
                <span className="img-shimmer" />
              </div>
            ))}
          </div>
        </div>
      ) : products.length > 0 ? (
        <Swiper
          modules={[Navigation, Pagination, Autoplay]}
          navigation
          pagination={{ clickable: true }}
          autoplay={breakpoint === 'mobile' ? { delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
          slidesPerView={1}
          breakpoints={{
            0: { spaceBetween: 12 },
            768: { spaceBetween: 16 },
            1024: { spaceBetween: 20 },
          }}
          className="featured-products-slider"
        >
          {slides.map((group, index) => (
            <SwiperSlide key={`${slideKey}-${index}`}>
              <div className="slide-grid">
                {group.map((product) => (
                  <div className="slide-card" key={product.id}>
                    <ProductListCard product={product} viewMode="grid" />
                  </div>
                ))}
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      ) : (
        <p className="shelf-empty">Nothing here just yet.</p>
      )}
    </section>
  );
}
