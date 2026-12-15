'use client';
import { useEffect } from 'react';
import { setStickyHeaderData } from '@/lib/stickyHeaderStore';
import { Mail, Phone, MapPin, MessageCircle } from 'lucide-react';
import QuietHero from '@/components/flora/QuietHero';

export default function ContactUs() {

  useEffect(() => {
    setStickyHeaderData({ title: "Contact Us", subtitle: "We'd love to hear from you" });
    return () => setStickyHeaderData({ title: null, subtitle: null });
  }, []);

  return (
    <div className="quiet">
      <QuietHero title="Contact Us" subtitle="We'd love to hear from you" still="calathea" index={false} />

      <div className="quiet-body">

        <div className="content-section">
          <h2>Contact Information</h2>
          <p>
            Have questions about our plants, need care advice, or want to know more about our services? 
            Our team is here to help you every step of the way.
          </p>

          <div className="contact-grid">
            <div className="contact-card">
              <div className="icon-wrapper">
                <Phone size={28} />
              </div>
              <h3>Call Us</h3>
              <p><a href="tel:+91 92047 45612">+91 92047 45612</a></p>
              <p>Mon-Sat: 9 AM - 7 PM</p>
            </div>

            <div className="contact-card">
              <div className="icon-wrapper">
                <Mail size={28} />
              </div>
              <h3>Email Us</h3>
              <p><a href="mailto:contact@vrikshvalley.com">contact@vrikshvalley.com</a></p>
              <p>We&apos;ll respond within 24 hours</p>
            </div>

            <div className="contact-card">
              <div className="icon-wrapper">
                <MessageCircle size={28} />
              </div>
              <h3>WhatsApp</h3>
              <p><a href="https://wa.me/+919204745612" target="_blank">+91 92047 45612</a></p>
              <p>Quick responses guaranteed</p>
            </div>

            <div className="contact-card">
              <div className="icon-wrapper">
                <MapPin size={28} />
              </div>
              <h3>Visit Us</h3>
              <p>Vriksh Valley Store</p>
              <p>Dungra, Ranchi, Jharkhand</p>
            </div>
          </div>
        </div>

        <div className="content-section">
          <h2>Business Hours</h2>
          <ul>
            <li><strong>Monday - Saturday:</strong> 9:00 AM - 7:00 PM</li>
            <li><strong>Sunday:</strong> 10:00 AM - 5:00 PM</li>
            <li><strong>Public Holidays:</strong> Closed</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
