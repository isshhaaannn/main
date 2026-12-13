"use client";

import { useCallback, useEffect, useState } from "react";
import { authFetch } from "@/lib/authFetch";

/** Calls an admin API and returns its JSON, or throws with a message to show. */
export async function adminFetch(url, method = "GET", body) {
  const res = await authFetch(url, {
    method,
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 403) throw new Error("This account is not staff. Ask the owner to add it to ADMIN_EMAILS.");
    throw new Error(json?.error?.message || "Something went wrong");
  }
  return json;
}

/** { data, error, reload } for one GET. */
export function useAdminData(url) {
  const [state, setState] = useState({ url: null, data: null, error: "" });
  const reload = useCallback(async () => {
    try {
      const data = await adminFetch(url);
      setState({ url, data, error: "" });
    } catch (e) {
      setState({ url, data: null, error: e.message });
    }
  }, [url]);
  useEffect(() => {
    reload();
  }, [reload]);
  // an answer for an earlier address is not shown under the new one
  return { data: state.url === url ? state.data : null, error: state.url === url ? state.error : "", reload };
}
