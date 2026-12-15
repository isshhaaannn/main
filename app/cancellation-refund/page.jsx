'use client';
import { useEffect } from 'react';
import { setStickyHeaderData } from '@/lib/stickyHeaderStore';
import { RETURN_RULE, RETURN_REMEDY, RETURN_WINDOW_HOURS, damageReportLink } from '@/lib/policy';
import QuietHero from '@/components/flora/QuietHero';

export default function CancellationReturn() {

  useEffect(() => {
    setStickyHeaderData({ title: "Cancellation & Refund Policy", subtitle: "Clear and transparent policies for your peace of mind" });
    return () => setStickyHeaderData({ title: null, subtitle: null });
  }, []);

  return (
    <div className="quiet">
      <QuietHero title="Cancellation & Refund Policy" subtitle="Clear and transparent policies for your peace of mind" still="stone" />

      <div className="quiet-body">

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
