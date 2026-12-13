"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminFetch, useAdminData } from "./api";
import { money } from "./format";

const CUSTOMER = [["name", "Name", true], ["phone", "Phone", true], ["email", "Email", false]];
const ADDRESS = [["line1", "Address"], ["line2", "Area / landmark"], ["city", "City"], ["state", "State"], ["pincode", "PIN code"]];

/** An order taken on WhatsApp or by phone. Prices come from the catalogue. */
export default function NewOrder() {
  const router = useRouter();
  const { data, error } = useAdminData("/api/admin/products");
  const [customer, setCustomer] = useState({ name: "", phone: "", email: "" });
  const [address, setAddress] = useState({ line1: "", line2: "", city: "", state: "", pincode: "" });
  const [lines, setLines] = useState([]);
  const [term, setTerm] = useState("");
  const [paid, setPaid] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  if (error) return <p className="adm-error adm-center">{error}</p>;
  if (!data) return <p className="adm-center">Loading…</p>;

  const q = term.trim().toLowerCase();
  const matches = q ? data.products.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 8) : [];

  const add = async (product) => {
    setTerm("");
    setMsg("");
    try {
      const { form } = await adminFetch(`/api/admin/products/${encodeURIComponent(product.id)}`);
      setLines((all) => [...all, {
        key: `${product.id}-${Date.now()}`,
        id: product.id,
        name: form.name,
        listed: form.priceOnRequest ? null : form.price,
        stock: form.stock,
        variants: form.variants,
        sizes: form.sizes,
        colors: form.colors,
        quantity: 1,
        variant: form.variants[0]?.label || "",
        size: form.sizes[0] || "",
        color: form.colors[0] || "",
        price: "",
      }]);
    } catch (e) {
      setMsg(e.message);
    }
  };

  const change = (key, patch) => setLines((all) => all.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const unit = (l) => Number(l.price || l.variants.find((v) => v.label === l.variant)?.price || l.listed || 0);
  const total = lines.reduce((sum, l) => sum + unit(l) * Number(l.quantity || 0), 0);

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const made = await adminFetch("/api/admin/orders", "POST", {
        customer,
        address,
        paid,
        delivered,
        note,
        items: lines.map((l) => ({ id: l.id, quantity: Number(l.quantity), variant: l.variant || null, size: l.size || null, color: l.color || null, price: l.price })),
      });
      router.replace(`/admin/orders/${encodeURIComponent(made.order_id)}`);
    } catch (e) {
      setMsg(e.message);
      setBusy(false);
    }
  };

  const picker = (l, key, list, label) =>
    list.length > 0 && (
      <select value={l[key]} onChange={(e) => change(l.key, { [key]: e.target.value })} aria-label={`${l.name} ${label}`}>
        {list.map((x) => <option key={x}>{x}</option>)}
      </select>
    );

  return (
    <form onSubmit={save}>
      <Link href="/admin" prefetch={false} className="adm-back">← All orders</Link>
      <div className="adm-head"><h1>Add order</h1></div>

      <div className="adm-card adm-fields">
        {CUSTOMER.map(([key, label, required]) => (
          <label key={key} className="adm-field">
            {label}
            <input required={required} value={customer[key]} onChange={(e) => setCustomer({ ...customer, [key]: e.target.value })} type={key === "email" ? "email" : "text"} />
          </label>
        ))}
        {ADDRESS.map(([key, label]) => (
          <label key={key} className="adm-field">
            {label}
            <input value={address[key]} onChange={(e) => setAddress({ ...address, [key]: e.target.value })} />
          </label>
        ))}
      </div>

      <div className="adm-card">
        <h2>Products</h2>
        <label className="adm-field">
          Add a product
          <input type="search" value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }} placeholder="Type a name" />
        </label>
        {matches.length > 0 && (
          <ul className="adm-matches">
            {matches.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => add(p)}>
                  {p.name} <small>{p.priceOnRequest ? "Price on request" : money(p.price)} · {p.stock} in stock</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        {lines.map((l) => (
          <div key={l.key} className="adm-line adm-line--order">
            <span>{l.name}<small>{l.stock} in stock</small></span>
            {picker(l, "variant", l.variants.map((v) => v.label), "option")}
            {picker(l, "size", l.sizes, "size")}
            {picker(l, "color", l.colors, "colour")}
            <input type="number" min="1" max="50" value={l.quantity} onChange={(e) => change(l.key, { quantity: e.target.value })} aria-label={`${l.name} quantity`} />
            <input type="number" min="1" step="any" value={l.price} onChange={(e) => change(l.key, { price: e.target.value })} required={l.listed === null} placeholder={l.listed === null ? "Agreed ₹" : `₹${unit(l)}`} aria-label={`${l.name} agreed price`} />
            <button type="button" className="adm-btn" onClick={() => setLines(lines.filter((x) => x.key !== l.key))}>Remove</button>
          </div>
        ))}
      </div>

      <div className="adm-card">
        <label className="adm-tick"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />Already paid</label>
        <label className="adm-tick"><input type="checkbox" checked={delivered} onChange={(e) => setDelivered(e.target.checked)} />Already delivered</label>
        <label className="adm-field">Note<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} /></label>
      </div>

      <div className="adm-savebar">
        <span role="status">{msg || (lines.length ? `Total ${money(total)}` : "")}</span>
        <button className="adm-btn adm-btn--primary" disabled={busy || !lines.length}>{busy ? "Saving…" : "Save order"}</button>
      </div>
    </form>
  );
}
