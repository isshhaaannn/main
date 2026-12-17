'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Check } from 'lucide-react';
import WhatsAppGlyph from '@/components/general/WhatsAppGlyph';
import { checkOrderAddress, orderMessage, whatsappLink } from '@/lib/whatsappOrder';
import { forgetDelivery, readDelivery, saveDelivery, useDelivery } from '@/lib/hooks/useDelivery';
import { trackItems } from '@/lib/track';
import '@/styles/flora/order.scss';

const EMPTY = { name: '', pincode: '', city: '', line: '', landmark: '' };
const money = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/** Opens WhatsApp beside the shop; inside app browsers, where that is blocked, in its place. */
const openChat = (url) => {
  const tab = window.open(url, '_blank');
  if (tab) tab.opener = null;
  else window.location.href = url;
};

/**
 * The step between the cart and WhatsApp: who and where. The message then arrives complete, and
 * the shop can confirm it in one reply. `order` is { items, savings, quote, tracked }.
 */
export default function OrderSheet({ order, onClose }) {
  const id = useId();
  const dialog = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(null);
  const { dates, city, refused } = useDelivery(form.pincode);
  const total = order.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const count = order.items.reduce((sum, i) => sum + i.qty, 0);

  useEffect(() => {
    setForm({ ...EMPTY, ...readDelivery() });
    const el = dialog.current;
    el.showModal();
    el.querySelector('h2').focus(); // not the first field: that would raise the keyboard over the form
    document.documentElement.classList.add('order-open');
    trackItems('begin_checkout', order.tracked || []);
    return () => { document.documentElement.classList.remove('order-open'); el.close(); };
    // once per opening
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // the courier knows the town: fill it in unless the customer already has
  useEffect(() => { if (city) setForm((f) => (f.city ? f : { ...f, city })); }, [city]);

  const change = (name) => (e) => {
    const value = name === 'pincode' ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const send = (address) => {
    const url = whatsappLink(orderMessage(order, address, address && !refused ? dates : ''));
    trackItems('whatsapp_order', order.tracked || [], { with_address: Boolean(address) });
    setSent(url);
    openChat(url);
  };
  const submit = (e) => {
    e.preventDefault();
    const { value, errors: missing } = checkOrderAddress(form);
    if (missing) {
      setErrors(missing);
      const first = ['name', 'pincode', 'city', 'line'].find((n) => missing[n]);
      document.getElementById(`${id}-${first}`)?.focus();
      return;
    }
    saveDelivery(value);
    send(value);
  };

  const field = (name, label, props = {}) => (
    <div className={`order__field order__field--${name}${errors[name] ? ' has-error' : ''}`}>
      <label htmlFor={`${id}-${name}`}>{label}</label>
      <input
        id={`${id}-${name}`}
        type="text"
        value={form[name]}
        onChange={change(name)}
        aria-invalid={Boolean(errors[name])}
        aria-describedby={errors[name] ? `${id}-${name}-error` : undefined}
        {...props}
      />
      {errors[name] && <small id={`${id}-${name}-error`} role="alert">{errors[name]}</small>}
    </div>
  );

  return createPortal(
    <dialog
      ref={dialog}
      className="order"
      aria-labelledby={`${id}-title`}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => e.stopPropagation()} // Escape closes this, not the cart under it
      onClick={(e) => { if (e.target === dialog.current) onClose(); }}
    >
      <div className="order__sheet">
        <header>
          <h2 id={`${id}-title`} tabIndex={-1}>{sent ? 'Now press send in WhatsApp' : 'Where should it go?'}</h2>
          <button type="button" className="order__close" onClick={onClose} aria-label="Close"><X size={20} strokeWidth={1.4} /></button>
        </header>

        {sent ? (
          <div className="order__sent" role="status">
            <Check size={44} strokeWidth={0.9} aria-hidden="true" />
            <p>Your order is written out in the chat. Press send, and we reply to confirm it and tell you how to pay.</p>
            <button type="button" className="order__go" onClick={() => openChat(sent)}><WhatsAppGlyph /> Open WhatsApp again</button>
            <button type="button" className="order__plain" onClick={onClose}>Back to the shop</button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <p className="order__sum">
              <span>{count === 1 ? order.items[0].name : `${count} items`}</span>
              <strong>{order.quote ? 'Price on request' : `${money(total)}, free delivery`}</strong>
            </p>
            {field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}
            <div className="order__pair">
              {field('pincode', 'Pincode', { inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 6 })}
              {field('city', 'City or town', { autoComplete: 'address-level2', maxLength: 60 })}
            </div>
            <p className="order__when" aria-live="polite">
              {refused ? 'Our courier does not reach this pincode yet. Send the order and we will look for a way.' : dates && <>Arrives around <strong>{dates}</strong></>}
            </p>
            {field('line', 'House number, street and area', { autoComplete: 'street-address', maxLength: 160 })}
            {field('landmark', 'Landmark (optional)', { autoComplete: 'off', maxLength: 80, enterKeyHint: 'send' })}
            <button type="submit" className="order__go"><WhatsAppGlyph /> Continue on WhatsApp</button>
            <p className="order__note">
              You pay nothing now. Your details stay on this device until you send the message.{' '}
              <button type="button" onClick={() => { forgetDelivery(); setForm(EMPTY); }}>Clear them</button>
            </p>
            <button type="button" className="order__plain" onClick={() => send(null)}>Give my address in the chat instead</button>
          </form>
        )}
      </div>
    </dialog>,
    document.body
  );
}
