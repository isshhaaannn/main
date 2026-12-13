'use client';
import Link from 'next/link';
import { Leaf } from 'lucide-react';
import '@/styles/ads.scss';

const LABEL_PAGES = {
  'Premium Collection': '/premium-collection',
  'Rare Plants': '/premium-collection',
  'Terrace Garden': '/category/plants/outdoor-plants',
  'Gifting Plants': '/category/plants/indoor-plants',
  'Plant Care Essentials': '/category/plant-care',
  'Decor Planters': '/category/planters',
};

export default function Ads({ items = [], bgColor = 'primary', speed = 30, textColor, renderLinks = true, direction = 'normal' }) {
  // First item is always "Bring nature home..." - don't make it a link
  const firstItem = items[0];
  const categoryItems = items.slice(1); // Rest are category links

  // Duplicate items for seamless loop
  const duplicatedCategories = categoryItems.length === 0
    ? []
    : [...categoryItems, ...categoryItems, ...categoryItems, ...categoryItems];

  return (
    <div className={`ads-banner bg-${bgColor} text-${textColor}`}>
      <div 
        className="ads-marquee"
        style={{ '--speed': `${speed}s` }}
      >
        <div className={`ads-content ${direction === 'reverse' ? 'reverse' : ''}`}>
          {/* First item - not a link */}
          {firstItem && (
            <>
              <div className="ads-item">
                <span className="ads-text">{firstItem}</span>
                <Leaf size={16} className="ads-separator" />
              </div>
              <div className="ads-item">
                <span className="ads-text">{firstItem}</span>
                <Leaf size={16} className="ads-separator" />
              </div>
              <div className="ads-item">
                <span className="ads-text">{firstItem}</span>
                <Leaf size={16} className="ads-separator" />
              </div>
              <div className="ads-item">
                <span className="ads-text">{firstItem}</span>
                <Leaf size={16} className="ads-separator" />
              </div>
            </>
          )}
          
          {/* Category items - links or plain text depending on prop */}
          {duplicatedCategories.map((item, index) => {
            // some labels have their own page; the rest are subcategory listings
            const path = LABEL_PAGES[item] || `/products/category/${item.toLowerCase().replace(/\s+/g, '-')}`;
            if (renderLinks) {
              return (
                <Link
                  key={index}
                  href={path}
                  className="ads-item ads-link"
                >
                  <span className="ads-text">{item}</span>
                  <Leaf size={16} className="ads-separator" />
                </Link>
              );
            }

            return (
              <div key={index} className="ads-item">
                <span className="ads-text">{item}</span>
                <Leaf size={16} className="ads-separator" />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
