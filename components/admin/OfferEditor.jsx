"use client";

import { useEffect, useState } from "react";
import { adminFetch, useAdminData } from "./api";
import { CATEGORIES } from "@/lib/admin/productForm";

/** A saved time as the date box wants it, in India time. */
const toBox = (iso) => (iso ? new Date(Date.parse(iso) + 5.5 * 3_600_000).toISOString().slice(0, 16) : "");

const fresh = () => ({
  title: "",
  tagline: "",
  discountPercent: 10,
  match: {},
  startsAt: toBox(new Date().toISOString()),
  endsAt: toBox(new Date(Date.now() + 7 * 86_400_000).toISOString()),
  cycleDays: "",
});
const forForm = (list) => list.map((o) => ({ ...o, match: o.match || {}, startsAt: toBox(o.startsAt), endsAt: toBox(o.endsAt), cycleDays: o.cycleDays || "" }));

export default function OfferEditor() {
  const { data, error } = useAdminData("/api/admin/offers");
  const [offers, setOffers] = useState(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (data) setOffers(forForm(data.offers));
  }, [data]);

  if (error) return <p className="adm-error adm-center">{error}</p>;
  if (!offers) return <p className="adm-center">Loading…</p>;

  const change = (i, patch) => setOffers((list) => list.map((o, n) => (n === i ? { ...o, ...patch } : o)));
  const match = (i, key, value) => change(i, { match: { ...offers[i].match, [key]: value } });

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const saved = await adminFetch("/api/admin/offers", "PUT", { offers });
      setOffers(forForm(saved.offers));
      setMsg("Saved.");
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save}>
      <div className="adm-head">
        <h1>Offers</h1>
        <button type="button" className="adm-btn" onClick={() => setOffers([...offers, fresh()])}>Add offer</button>
      </div>
      <p className="adm-explain">
        Offers are switched off and do not show in the shop. They displayed a discount while the customer paid the full price. You can still edit them here; a developer must make the discount real before they go live.
      </p>
      {offers.map((o, i) => (
        <fieldset key={o.id || `new-${i}`} className="adm-card adm-fields">
          <legend className="adm-sr">{o.title || "New offer"}</legend>
          <label className="adm-field">Title<input required value={o.title} onChange={(e) => change(i, { title: e.target.value })} /></label>
          <label className="adm-field">Discount %<input type="number" min="1" max="90" required value={o.discountPercent} onChange={(e) => change(i, { discountPercent: e.target.value })} /></label>
          <label className="adm-field adm-field--wide">Line under the title<input value={o.tagline} onChange={(e) => change(i, { tagline: e.target.value })} /></label>
          <label className="adm-field">
            Category
            <select value={o.match.category || ""} onChange={(e) => match(i, "category", e.target.value)}>
              <option value="">Any category</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="adm-field">Only from price (₹)<input type="number" min="0" value={o.match.minPrice || ""} onChange={(e) => match(i, "minPrice", e.target.value)} /></label>
          <label className="adm-tick"><input type="checkbox" checked={Boolean(o.match.featured)} onChange={(e) => match(i, "featured", e.target.checked)} />Featured products only</label>
          <label className="adm-field">Starts (India time)<input type="datetime-local" required value={o.startsAt} onChange={(e) => change(i, { startsAt: e.target.value })} /></label>
          <label className="adm-field">Ends<input type="datetime-local" required value={o.endsAt} onChange={(e) => change(i, { endsAt: e.target.value })} /></label>
          <label className="adm-field">Repeat every (days, empty for once)<input type="number" min="1" max="365" value={o.cycleDays} onChange={(e) => change(i, { cycleDays: e.target.value })} /></label>
          <button type="button" className="adm-btn adm-btn--danger" onClick={() => setOffers(offers.filter((_, n) => n !== i))}>Remove offer</button>
        </fieldset>
      ))}
      {!offers.length && <p className="adm-center">No offers. The shop shows none after you save.</p>}
      <div className="adm-savebar">
        <span role="status">{msg}</span>
        <button className="adm-btn adm-btn--primary" disabled={busy}>Save offers</button>
      </div>
    </form>
  );
}
