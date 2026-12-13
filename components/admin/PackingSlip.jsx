"use client";

import Link from "next/link";
import { useAdminData } from "./api";
import { when } from "./format";

/** What goes in the box and where it goes. Printed without the admin bars. */
export default function PackingSlip({ orderId }) {
  const { data, error } = useAdminData(`/api/admin/orders/${encodeURIComponent(orderId)}`);
  if (error) return <p className="adm-error adm-center">{error}</p>;
  if (!data) return <p className="adm-center">Loading…</p>;
  const order = data.order;
  const a = order.shipping_address;

  return (
    <section className="adm-slip">
      <div className="adm-head adm-noprint">
        <Link href={`/admin/orders/${encodeURIComponent(orderId)}`} prefetch={false} className="adm-back">← Order</Link>
        <button className="adm-btn adm-btn--primary" onClick={() => window.print()}>Print</button>
      </div>
      <div className="adm-card">
        <h1>Vriksh Valley · Packing slip</h1>
        <p>Order <b>{order.order_id}</b> · {when(order.order_date)}{order.waybill ? ` · Tracking ${order.waybill}` : ""}</p>
        <h2>Deliver to</h2>
        <p className="adm-addr">
          {a
            ? [a.name, a.line1, a.line2, a.landmark, [a.city, a.state].filter(Boolean).join(", "), a.pincode && `PIN ${a.pincode}`, a.phone || order.customer_phone].filter(Boolean).join("\n")
            : [order.customer_name, order.customer_phone, "No address on this order"].filter(Boolean).join("\n")}
        </p>
        <table>
          <thead>
            <tr><th>Item</th><th>Qty</th><th>Packed</th></tr>
          </thead>
          <tbody>
            {(order.items || []).map((i, n) => (
              <tr key={n}>
                <td>{i.name}<small>{[i.variant, i.size, i.color].filter(Boolean).join(" · ")}</small></td>
                <td>{i.quantity}</td>
                <td><span className="adm-box" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
