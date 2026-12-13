"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch, useAdminData } from "./api";
import { money, when } from "./format";

const TABS = [
  ["all", "All"],
  ["attention", "Needs attention"],
  ["paid", "Paid"],
  ["shipment_failed", "Shipment failed"],
  ["service", "Plant Doctor"],
  ["returns", "Returns"],
];

function Row({ o }) {
  return (
    <Link href={`/admin/orders/${encodeURIComponent(o.order_id)}`} prefetch={false} className={`adm-row ${o.needs_attention ? "is-flag" : ""}`}>
      <span className="adm-row__id">{o.order_id}<small>{when(o.order_date)}</small></span>
      <span>{o.customer_name || "-"}<small>{o.kind === "service" ? `Plant Doctor · ${o.appointment?.date || ""} ${o.appointment?.time || ""}` : `${o.item_count} item(s)${o.source === "whatsapp" ? " · WhatsApp" : ""}`}</small></span>
      <span>
        <i className={`adm-pill st-${o.status}`}>{o.status}</i>
        <i className={`adm-pill pay-${o.payment_status}`}>{o.payment_status}</i>
        {o.shipment_status && <i className={`adm-pill ship-${o.shipment_status}`}>{o.shipment_status}</i>}
      </span>
      <span className="adm-row__total">{money(o.total)}</span>
    </Link>
  );
}

export default function OrdersList() {
  const [filter, setFilter] = useState("all");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const { data, error, reload } = useAdminData(`/api/admin/orders?filter=${filter}&q=${encodeURIComponent(q)}`);
  const [older, setOlder] = useState({ rows: [], next: undefined });
  const [moreError, setMoreError] = useState("");

  // a fresh first page starts the list again
  useEffect(() => {
    setOlder({ rows: [], next: undefined });
    setMoreError("");
  }, [data]);

  const rows = data ? [...data.rows, ...older.rows] : [];
  const next = older.next === undefined ? data?.next : older.next;

  const more = async () => {
    try {
      const page = await adminFetch(`/api/admin/orders?filter=${filter}&before=${encodeURIComponent(next)}`);
      setOlder((o) => ({ rows: [...o.rows, ...page.rows], next: page.next }));
    } catch (e) {
      setMoreError(e.message);
    }
  };

  return (
    <section>
      <div className="adm-head">
        <h1>Orders</h1>
        <span className="adm-actions">
          <button className="adm-btn" onClick={reload}>Refresh</button>
          <Link href="/admin/orders/new" prefetch={false} className="adm-btn adm-btn--primary">Add order</Link>
        </span>
      </div>
      <form className="adm-search" role="search" onSubmit={(e) => { e.preventDefault(); setQ(typed.trim()); }}>
        <input type="search" value={typed} onChange={(e) => { setTyped(e.target.value); if (!e.target.value) setQ(""); }} placeholder="Search all orders: name, phone, email, order number" aria-label="Search all orders" />
        <button className="adm-btn">Search</button>
      </form>
      {!q && (
        <nav className="adm-tabs">
          {TABS.map(([key, label]) => (
            <button key={key} className={filter === key ? "is-on" : ""} onClick={() => setFilter(key)}>
              {label}
              {data?.counts?.[key] > 0 && <b>{data.counts[key]}</b>}
            </button>
          ))}
        </nav>
      )}
      {error ? (
        <p className="adm-error adm-center">{error}</p>
      ) : !data ? (
        <p className="adm-center">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="adm-center">{q ? "No order matches that." : "Nothing here."}</p>
      ) : (
        <div className="adm-table">
          {rows.map((o) => <Row key={o.order_id} o={o} />)}
        </div>
      )}
      {next && <p className="adm-center"><button className="adm-btn" onClick={more}>Load older orders</button></p>}
      {moreError && <p className="adm-error adm-center">{moreError}</p>}
    </section>
  );
}
