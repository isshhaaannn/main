'use client';
import { useEffect } from 'react';
import Image from 'next/image';
import Breadcrumbs from '@/components/general/Breadcrumbs';
import { setStickyHeaderData } from '@/lib/stickyHeaderStore';
import { useSplitType } from '@/lib/hooks/useSplitType';
import '@/styles/pages.scss';
import { RETURN_RULE, RETURN_REMEDY, RETURN_WINDOW_HOURS, damageReportLink } from '@/lib/policy';

export default function CancellationReturn() {
  const bannerRef = useSplitType('.hero-banner h1', { delay: 0.1, stagger: 0.05, duration: 0.7 });

  useEffect(() => {
    setStickyHeaderData({ title: "Cancellation & Refund Policy", subtitle: "Clear and transparent policies for your peace of mind" });
    return () => setStickyHeaderData({ title: null, subtitle: null });
  }, []);

  return (
    <div className="page-container">
      
      {/* Hero Banner */}
      <div className="hero-banner" ref={bannerRef}>
        <picture>
          <source media="(max-width: 768px)" srcSet="/pages/CancellationTermsMobile.webp" />
          <Image
            src="/pages/CancellationTermsDesktop.webp"
            alt="Cancellation & Refund Policy - Vriksh Valley"
            fill
            priority
            className="hero-image"
            style={{ objectFit: 'cover' }}
          />
        </picture>
        <div className="hero-overlay">
          <h1>Cancellation & Refund Policy</h1>
          <p>Clear and transparent policies for your peace of mind</p>
        </div>
      </div>

      <Breadcrumbs items={[{ label: 'Cancellation & Return Policy' }]} />
      
      <div className="page-content">
        <div className="page-header">
          <h1>Cancellation and Refund Policy – Vriksh Valley</h1>
          <p>Clear and transparent policies for your peace of mind</p>
        </div>

        <div className="content-section">
          <h2>What we take back</h2>
          <p>
            <strong>{RETURN_RULE}</strong> This covers live plants, planters, tools and accessories. {RETURN_REMEDY}
          </p>

          <h2>How to report damage</h2>
          <ul>
            <li>Record a video while you open the package</li>
            <li>Within {RETURN_WINDOW_HOURS} hours of delivery, send the video and your order number to us on <a href={damageReportLink()} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
            <li>Keep the item and its packaging until we reply</li>
          </ul>

          <h2>Refunds</h2>
          <p>
            Approved refunds go back to the original payment method within 7-10 working days.
          </p>

          <h2>Not covered</h2>
          <ul>
            <li>Items that arrive in good condition, including a change of mind</li>
            <li>Damage reported more than {RETURN_WINDOW_HOURS} hours after delivery</li>
            <li>Claims without an unboxing video</li>
            <li>Plants damaged by care after delivery</li>
          </ul>

          <h2>Order Cancellation</h2>
          <p>
            You can cancel your order before it has been dispatched by contacting our customer support team. Once the order is shipped, cancellation is not possible. If it arrives damaged, report it as described above.
          </p>

          <h2>Contact for Cancellations and Returns</h2>
          <p>
            For cancellations and damaged items, reach us at:<br />
            <strong>Phone:</strong> +91 92047 45612<br />
            <strong>Email:</strong> contact@vrikshvalley.com<br />
            Our team is available to assist you with your concerns.
          </p>
        </div>
      </div>
    </div>
  );
}
