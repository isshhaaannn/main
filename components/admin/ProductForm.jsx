"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminFetch } from "./api";
import { CATEGORIES } from "@/lib/admin/productForm";
import { cdnImage } from "@/lib/cdnImage";

const EMPTY = {
  name: "", category: "Plants", subcategories: [], priceOnRequest: false, price: "", variants: [], stock: 0,
  weightGrams: "", box: { l: "", w: "", h: "" }, featured: false, new_arrivals: true, images: [],
  knowAboutProduct: "", description: "", additionalDetails: "", whatsInTheBox: "", sizes: [], colors: [],
  color: "", petFriendly: "", maintenanceLevel: "", light: "", searchKeywords: [],
};
const LISTS = ["subcategories", "sizes", "colors", "searchKeywords"];

/** Lists are typed with commas; they are split only when saving. */
const toText = (form) => ({ ...form, ...Object.fromEntries(LISTS.map((k) => [k, form[k].join(", ")])) });
const fromText = (form) => ({ ...form, ...Object.fromEntries(LISTS.map((k) => [k, form[k].split(",").map((s) => s.trim()).filter(Boolean)])) });

export default function ProductForm({ id }) {
  const router = useRouter();
  const [form, setForm] = useState(id ? null : toText(EMPTY));
  const [slug, setSlug] = useState("");
  const [picture, setPicture] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    adminFetch(`/api/admin/products/${encodeURIComponent(id)}`)
      .then((data) => { setForm(toText(data.form)); setSlug(data.slug); })
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <p className="adm-error adm-center">{error}</p>;
  if (!form) return <p className="adm-center">Loading…</p>;

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const field = (key, label, props = {}) => (
    <label className="adm-field">
      {label}
      <input value={form[key]} onChange={(e) => set(key, e.target.value)} {...props} />
    </label>
  );
  const area = (key, label, rows = 3) => (
    <label className="adm-field adm-field--wide">
      {label}
      <textarea rows={rows} value={form[key]} onChange={(e) => set(key, e.target.value)} />
    </label>
  );
  const tick = (key, label) => (
    <label className="adm-tick">
      <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />
      {label}
    </label>
  );
  const option = (i, key, value) => set("variants", form.variants.map((v, n) => (n === i ? { ...v, [key]: value } : v)));

  const addPicture = () => {
    if (!picture.trim()) return;
    set("images", [...form.images, picture.trim()]);
    setPicture("");
  };

  const upload = async (files) => {
    setBusy(true);
    setMsg("");
    try {
      for (const file of files) {
        if (file.size > 10_000_000) throw new Error(`${file.name} is over 10 MB`);
        const { url, fields } = await adminFetch("/api/admin/upload", "POST", {});
        const data = new FormData();
        for (const [k, v] of Object.entries(fields)) data.append(k, v);
        data.append("file", file);
        const res = await fetch(url, { method: "POST", body: data });
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error?.message || "Upload failed");
        setForm((f) => ({ ...f, images: [...f.images, json.secure_url] }));
      }
      setMsg("Uploaded. Save the product to keep it.");
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      if (id) {
        const { changed } = await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, "PUT", fromText(form));
        setMsg(changed ? "Saved. The shop shows it now; product lists within a minute or two." : "Nothing had changed.");
      } else {
        const made = await adminFetch("/api/admin/products", "POST", fromText(form));
        router.replace(`/admin/products/${encodeURIComponent(made.id)}`);
      }
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Remove ${form.name} from the shop?`)) return;
    setBusy(true);
    try {
      await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, "DELETE", {});
      router.replace("/admin/products");
    } catch (e) {
      setMsg(e.message);
      setBusy(false);
    }
  };

  const hasOptions = form.variants.length > 0;

  return (
    <form onSubmit={save}>
      <Link href="/admin/products" prefetch={false} className="adm-back">← All products</Link>
      <div className="adm-head">
        <h1>{id ? form.name : "New product"}</h1>
        {slug && <a className="adm-btn" href={`/products/${slug}`} target="_blank" rel="noopener noreferrer">View on the shop</a>}
      </div>

      <div className="adm-card adm-fields">
        {field("name", "Name", { required: true, maxLength: 150 })}
        <label className="adm-field">
          Category
          <select value={form.category} onChange={(e) => set("category", e.target.value)}>
            {!CATEGORIES.includes(form.category) && <option>{form.category}</option>}
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        {field("subcategories", "Subcategories (separate with commas)")}
        {tick("featured", "Featured")}
        {tick("new_arrivals", "New arrival")}
      </div>

      <div className="adm-card">
        <h2>Price</h2>
        {tick("priceOnRequest", "Price on request (no price shown, order on WhatsApp)")}
        {!form.priceOnRequest && !hasOptions && <div className="adm-fields">{field("price", "Price (₹)", { type: "number", min: 1, step: "any" })}</div>}
        {!form.priceOnRequest && form.variants.map((v, i) => (
          <div key={i} className="adm-line">
            <input value={v.label} onChange={(e) => option(i, "label", e.target.value)} placeholder="Option name" aria-label={`Option ${i + 1} name`} />
            <input type="number" min="1" step="any" value={v.price} onChange={(e) => option(i, "price", e.target.value)} placeholder="₹" aria-label={`Option ${i + 1} price`} />
            <button type="button" className="adm-btn" onClick={() => set("variants", form.variants.filter((_, n) => n !== i))}>Remove</button>
          </div>
        ))}
        {!form.priceOnRequest && (
          <button type="button" className="adm-btn" onClick={() => set("variants", hasOptions ? [...form.variants, { label: "", price: "" }] : [{ label: "", price: form.price }, { label: "", price: "" }])}>
            {hasOptions ? "Add another option" : "Sell in more than one option"}
          </button>
        )}
      </div>

      <div className="adm-card">
        <h2>Stock and delivery</h2>
        <div className="adm-fields">
          {field("stock", "In stock", { type: "number", min: 0, step: 1 })}
          {field("weightGrams", "Packed weight (grams)", { type: "number", min: 1, step: 1 })}
          {[["l", "Box length (cm)"], ["w", "Box width (cm)"], ["h", "Box height (cm)"]].map(([side, label]) => (
            <label key={side} className="adm-field">
              {label}
              <input type="number" min="1" value={form.box[side]} onChange={(e) => set("box", { ...form.box, [side]: e.target.value })} />
            </label>
          ))}
        </div>
      </div>

      <div className="adm-card">
        <h2>Pictures</h2>
        <ul className="adm-pictures">
          {form.images.map((src, i) => (
            <li key={`${src}-${i}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cdnImage(src, 240)} alt={`Picture ${i + 1}`} width={96} height={96} />
              {i > 0 ? (
                <button type="button" onClick={() => set("images", [src, ...form.images.filter((_, n) => n !== i)])}>Make first</button>
              ) : (
                <small>First picture</small>
              )}
              <button type="button" onClick={() => set("images", form.images.filter((_, n) => n !== i))}>Remove</button>
            </li>
          ))}
        </ul>
        <label className="adm-field">
          Upload from this computer
          <input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { upload([...e.target.files]); e.target.value = ""; }} />
        </label>
        <div className="adm-line">
          <input value={picture} onChange={(e) => setPicture(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPicture(); } }} placeholder="Or paste a Cloudinary link" aria-label="Picture link" />
          <button type="button" className="adm-btn" onClick={addPicture}>Add link</button>
        </div>
      </div>

      <div className="adm-card adm-fields">
        {area("knowAboutProduct", "Short description")}
        {area("description", "Full description", 6)}
        {area("additionalDetails", "Care guide (for example: Water - When soil is dry | Sunlight - Bright, indirect)")}
        {field("whatsInTheBox", "In the box")}
        {field("sizes", "Pot sizes (commas)")}
        {field("colors", "Colour choices (commas)")}
        {field("color", "Colour")}
        {field("maintenanceLevel", "Maintenance")}
        {field("petFriendly", "Pets")}
        {field("light", "Light")}
        {field("searchKeywords", "Search words (commas)")}
      </div>

      <div className="adm-savebar">
        <span role="status">{msg}</span>
        {id && <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={remove}>Remove product</button>}
        <button className="adm-btn adm-btn--primary" disabled={busy}>{busy ? "Working…" : id ? "Save" : "Add product"}</button>
      </div>
    </form>
  );
}
