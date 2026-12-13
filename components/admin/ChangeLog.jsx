"use client";

import { useState } from "react";
import { adminFetch, useAdminData } from "./api";
import { when } from "./format";

const show = (v) => {
  if (v === "" || v === null || v === undefined) return "empty";
  if (Array.isArray(v)) return v.map((x) => (typeof x === "object" ? x.name || x.label || JSON.stringify(x) : x)).join(", ") || "empty";
  return typeof v === "object" ? JSON.stringify(v) : String(v);
};

export default function ChangeLog() {
  const { data, error } = useAdminData("/api/admin/log");
  const [older, setOlder] = useState({ entries: [], next: undefined });
  const [moreError, setMoreError] = useState("");

  if (error) return <p className="adm-error adm-center">{error}</p>;
  if (!data) return <p className="adm-center">Loading…</p>;

  const entries = [...data.entries, ...older.entries];
  const next = older.next === undefined ? data.next : older.next;
  const more = async () => {
    try {
      const page = await adminFetch(`/api/admin/log?before=${encodeURIComponent(next)}`);
      setOlder((o) => ({ entries: [...o.entries, ...page.entries], next: page.next }));
    } catch (e) {
      setMoreError(e.message);
    }
  };

  return (
    <section>
      <div className="adm-head"><h1>Changes</h1></div>
      {!entries.length && <p className="adm-center">Nothing has been changed from here yet.</p>}
      <ol className="adm-log">
        {entries.map((e) => (
          <li key={e.id} className="adm-card">
            <p><b>{e.action}</b> · {e.target}<small>{when(e.at)} · {e.by}</small></p>
            {e.changes?.map((c, i) => (
              <p key={i} className="adm-change">{c.field}: <s>{show(c.from)}</s> → {show(c.to)}</p>
            ))}
          </li>
        ))}
      </ol>
      {next && <p className="adm-center"><button className="adm-btn" onClick={more}>Load older changes</button></p>}
      {moreError && <p className="adm-error adm-center">{moreError}</p>}
    </section>
  );
}
