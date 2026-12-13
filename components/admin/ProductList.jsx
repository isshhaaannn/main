"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { adminFetch, useAdminData } from "./api";
import { money } from "./format";
import { CATEGORIES } from "@/lib/admin/productForm";
import { cdnImage } from "@/lib/cdnImage";

const PER_PAGE = 50;
const QUICK = [
  ["stock", "Stock"],
  ["weightGrams", "Weight (g)"],
  ["l", "Box length (cm)"],
  ["w", "Width"],
  ["h", "Height"],
];
const current = (p, key) => (key === "stock" || key === "weightGrams" ? p[key] : p.box[key]);

export default function ProductList() {
  const { data, error, reload } = useAdminData("/api/admin/products");
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState("");
  const [quick, setQuick] = useState(false);
  const [edits, setEdits] = useState({});
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const found = useMemo(() => {
    const q = term.trim().toLowerCase();
    return (data?.products || []).filter((p) => (!category || p.category === category) && (!q || p.name.toLowerCase().includes(q)));
  }, [data, term, category]);

  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const at = Math.min(page, pages - 1);
  const rows = found.slice(at * PER_PAGE, (at + 1) * PER_PAGE);
  const dirty = Object.keys(edits).length;

  const value = (p, key) => edits[p.id]?.[key] ?? current(p, key);
  const edit = (p, key, v) =>
    setEdits((all) => {
      const next = { ...all, [p.id]: { ...all[p.id], [key]: v } };
      if (Object.entries(next[p.id]).every(([k, x]) => String(x) === String(current(p, k)))) delete next[p.id];
      return next;
    });

  const save = async () => {
    setBusy(true);
    setMsg("");
    try {
      const byId = new Map(data.products.map((p) => [p.id, p]));
      const changes = Object.entries(edits).map(([id, e]) => {
        const p = byId.get(id);
        const row = { id };
        if ("stock" in e) row.stock = e.stock;
        if ("weightGrams" in e) row.weightGrams = e.weightGrams;
        if ("l" in e || "w" in e || "h" in e) row.box = { l: e.l ?? p.box.l, w: e.w ?? p.box.w, h: e.h ?? p.box.h };
        return row;
      });
      const result = await adminFetch("/api/admin/products", "PATCH", { rows: changes });
      const failed = new Set(result.failed.map((f) => f.id));
      // what could not be saved stays in its boxes
      setEdits((all) => Object.fromEntries(Object.entries(all).filter(([id]) => failed.has(id))));
      setMsg(`Saved ${result.changed}.${result.failed.length ? ` ${result.failed.length} not saved: ${result.failed[0].message}` : ""}`);
      await reload();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (error) return <p className="adm-error adm-center">{error}</p>;
  if (!data) return <p className="adm-center">Loading…</p>;

  return (
    <section>
      <div className="adm-head">
        <h1>Products ({found.length})</h1>
        <span className="adm-actions">
          <button className="adm-btn" aria-pressed={quick} onClick={() => setQuick(!quick)}>Stock and weight</button>
          <Link href="/admin/products/new" prefetch={false} className="adm-btn adm-btn--primary">Add product</Link>
        </span>
      </div>
      <div className="adm-search">
        <input type="search" value={term} onChange={(e) => { setTerm(e.target.value); setPage(0); }} placeholder="Search by name" aria-label="Search products by name" />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(0); }} aria-label="Category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="adm-table">
        {rows.map((p) => (
          <div key={p.id} className={`adm-product ${quick ? "is-quick" : ""}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.image ? <img src={cdnImage(p.image, 120)} alt="" width={48} height={48} loading="lazy" /> : <span className="adm-noimg" />}
            <Link href={`/admin/products/${encodeURIComponent(p.id)}`} prefetch={false} className="adm-product__name">
              {p.name}
              <small>
                {p.category} · {p.priceOnRequest ? "Price on request" : money(p.price)}
                {p.options > 1 ? ` · ${p.options} options` : ""}
                {p.featured ? " · Featured" : ""}
              </small>
            </Link>
            {quick ? (
              <span className="adm-quick">
                {QUICK.map(([key, label]) => (
                  <label key={key}>
                    {label}
                    <input type="number" min="0" inputMode="numeric" className={edits[p.id] && key in edits[p.id] ? "is-changed" : ""} value={value(p, key)} onChange={(e) => edit(p, key, e.target.value)} />
                  </label>
                ))}
              </span>
            ) : (
              <i className={`adm-pill ${p.stock > 0 ? "pay-paid" : "pay-failed"}`}>{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</i>
            )}
          </div>
        ))}
      </div>
      {!rows.length && <p className="adm-center">No product matches that.</p>}

      {pages > 1 && (
        <p className="adm-pager">
          <button className="adm-btn" disabled={at === 0} onClick={() => setPage(at - 1)}>Previous</button>
          <span>Page {at + 1} of {pages}</span>
          <button className="adm-btn" disabled={at >= pages - 1} onClick={() => setPage(at + 1)}>Next</button>
        </p>
      )}
      {(dirty > 0 || msg) && (
        <div className="adm-savebar" role="status">
          <span>{msg || `${dirty} product(s) changed`}</span>
          {dirty > 0 && <button className="adm-btn adm-btn--primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save changes"}</button>}
        </div>
      )}
    </section>
  );
}
