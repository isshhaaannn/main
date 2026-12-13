"use client";

import { useState } from "react";
import { adminFetch, useAdminData } from "./api";

function Category({ category, onSaved }) {
  const [form, setForm] = useState(category);
  const [added, setAdded] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const picture = (key, label) => (
    <label className="adm-field">
      {label}
      <input value={form.imageUrl[key]} onChange={(e) => setForm({ ...form, imageUrl: { ...form.imageUrl, [key]: e.target.value } })} />
    </label>
  );
  const add = () => {
    if (!added.trim()) return;
    setForm({ ...form, subcategories: [...form.subcategories, { name: added.trim(), slug: "" }] });
    setAdded("");
  };
  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const { changed } = await adminFetch("/api/admin/categories", "PUT", {
        id: form.id,
        description: form.description,
        imageUrl: form.imageUrl,
        subcategories: form.subcategories,
      });
      setMsg(changed ? "Saved." : "Nothing had changed.");
      if (changed) onSaved();
    } catch (e) {
      setMsg(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="adm-card" onSubmit={save}>
      <h2>{category.name}</h2>
      <div className="adm-fields">
        <label className="adm-field adm-field--wide">
          Description
          <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        {picture("desktop", "Wide header picture")}
        {picture("mobile", "Phone header picture")}
      </div>
      <ul className="adm-chips">
        {form.subcategories.map((sub, i) => (
          <li key={sub.slug || `new-${i}`}>
            {sub.name}
            <button type="button" aria-label={`Remove ${sub.name}`} onClick={() => setForm({ ...form, subcategories: form.subcategories.filter((_, n) => n !== i) })}>×</button>
          </li>
        ))}
      </ul>
      <div className="adm-line">
        <input value={added} onChange={(e) => setAdded(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} placeholder="New subcategory" aria-label={`New subcategory in ${category.name}`} />
        <button type="button" className="adm-btn" onClick={add}>Add</button>
        <button className="adm-btn adm-btn--primary" disabled={busy}>Save</button>
      </div>
      {msg && <p className="adm-msg" role="status">{msg}</p>}
    </form>
  );
}

export default function CategoryEditor() {
  const { data, error, reload } = useAdminData("/api/admin/categories");
  if (error) return <p className="adm-error adm-center">{error}</p>;
  if (!data) return <p className="adm-center">Loading…</p>;
  return (
    <section>
      <div className="adm-head"><h1>Categories</h1></div>
      {data.categories.map((c) => <Category key={c.id} category={c} onSaved={reload} />)}
    </section>
  );
}
