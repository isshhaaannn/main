'use client';
import { useEffect, useId, useState } from 'react';
import { Truck } from 'lucide-react';
import { isPincode } from '@/lib/delivery';
import { readDelivery, saveDelivery, useDelivery } from '@/lib/hooks/useDelivery';
import { track } from '@/lib/track';

/** "When will it reach me?": six digits give the dates, and the next product remembers them. */
export default function PincodeCheck() {
  const id = useId();
  const [pincode, setPincode] = useState('');
  const { dates, refused } = useDelivery(pincode);

  useEffect(() => { setPincode(readDelivery().pincode || ''); }, []);

  const change = (e) => {
    const next = e.target.value.replace(/\D/g, '').slice(0, 6);
    setPincode(next);
    if (isPincode(next)) { saveDelivery({ pincode: next }); track('check_delivery'); }
  };

  return (
    <div className="pin">
      <Truck size={20} strokeWidth={1.4} aria-hidden="true" />
      <div className="pin__say">
        <label htmlFor={id}>Delivery to</label>
        <p aria-live="polite">
          {refused
            ? 'Our courier does not reach this pincode yet. Ask us on WhatsApp.'
            : dates
              ? <>Free, around <strong>{dates}</strong></>
              : pincode.length === 6
                ? 'Check the pincode and try again'
                : 'Free across India. Enter your pincode for the date.'}
        </p>
      </div>
      <input id={id} type="text" inputMode="numeric" autoComplete="postal-code" placeholder="Pincode" maxLength={6} value={pincode} onChange={change} />
    </div>
  );
}
