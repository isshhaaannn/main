'use client';
import { useState, useEffect } from 'react';
import { setStickyHeaderData } from '@/lib/stickyHeaderStore';
import { Search, Package } from 'lucide-react';
import { showErrorToast } from '@/lib/toastHelpers';
import QuietHero from '@/components/flora/QuietHero';

export default function TrackOrder() {
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    setStickyHeaderData({ title: "Track Your Order", subtitle: "Enter your order ID to track your shipment" });
    return () => setStickyHeaderData({ title: null, subtitle: null });
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!orderId.trim() || !email.trim()) {
      showErrorToast('Please enter your order ID and email');
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/orders/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: orderId.trim(), email: email.trim() }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error?.message || 'Could not look up that order');
      setResult(json.order);
    } catch (err) {
      showErrorToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="quiet">
      <QuietHero title="Track Your Order" subtitle="Enter your order ID to track your shipment" still="stone" index={false} />

      <div className="quiet-body">
        <div className="quiet-form">
          <form onSubmit={handleSubmit}>
            <label htmlFor="track-id">Order ID or tracking number</label>
            <input id="track-id" type="text" value={orderId} onChange={(e) => setOrderId(e.target.value)} placeholder="VV123456789" required />
            <label htmlFor="track-email">Email used at checkout</label>
            <input id="track-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
            <button type="submit" className="bracket" disabled={loading}>{loading ? 'Checking…' : 'Track order'}</button>
          </form>

          {result && (
            <div className="quiet-form__result" aria-live="polite">
              <h3>Order {result.order_id}</h3>
              <p>
                Status: <strong>{String(result.status).replace(/_/g, ' ')}</strong>
                {result.shipment_status ? <> · Shipment: <strong>{String(result.shipment_status).replace(/_/g, ' ')}</strong></> : null}
              </p>
              {result.appointment && <p>Consultation: {result.appointment.date} at {result.appointment.time} (IST)</p>}
              <ul>
                {result.items.map((i, n) => (
                  <li key={n}>{i.name}{i.options ? ` (${i.options})` : ''} × {i.quantity}</li>
                ))}
              </ul>
              {result.tracking_url && (
                <p>
                  <a href={result.tracking_url} target="_blank" rel="noopener noreferrer">Track the parcel with Delhivery</a>
                </p>
              )}
            </div>
          )}

          <div className="quiet-form__help">
            <h2>Where to find your order ID</h2>
            <ul>
              <li>Check your order confirmation email</li>
              <li>Look for the SMS sent after placing the order</li>
              <li>Find it in your account under &quot;My Orders&quot;</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
