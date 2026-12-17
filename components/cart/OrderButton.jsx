'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';

const OrderSheet = dynamic(() => import('./OrderSheet'), { ssr: false });

/** Any "Order on WhatsApp" button: asks for the address first (OrderSheet), then opens the chat. */
export default function OrderButton({ order, children, ...button }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" {...button} onClick={() => setOpen(true)} aria-haspopup="dialog">{children}</button>
      {open && <OrderSheet order={order} onClose={() => setOpen(false)} />}
    </>
  );
}
