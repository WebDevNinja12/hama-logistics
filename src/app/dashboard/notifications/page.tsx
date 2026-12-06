"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

type Note = { id: string; title: string; body: string; isRead: boolean; createdAt: string };

export default function NotificationsPage() {
  const [items, setItems] = useState<Note[]>([]);
  const [error, setError] = useState("");

  function load() {
    fetch("/api/notifications")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setItems(d.notifications || []);
      })
      .catch(() => setError("Could not load notifications"));
  }

  useEffect(() => { load(); }, []);

  async function markAll() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    load();
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Notifications</h1>
        <button type="button" className="btn-outline btn-sm" onClick={markAll}>Mark all read</button>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        {items.map((n) => (
          <div key={n.id} className={"card p-4 " + (n.isRead ? "opacity-70" : "")}>
            <p className="font-semibold text-brand-900">{n.title}</p>
            <p className="text-sm text-slate-600">{n.body}</p>
            <p className="mt-1 text-xs text-slate-400">{formatDate(n.createdAt)}</p>
          </div>
        ))}
        {items.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No notifications yet.</p>
        )}
      </div>
    </div>
  );
}
