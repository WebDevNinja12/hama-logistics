"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

type N = { id: string; title: string; body: string; isRead: boolean; createdAt: string };

export default function NotificationsPage() {
  const [items, setItems] = useState<N[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const res = await fetch("/api/notifications");
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed"); return; }
    setItems(data.notifications || []);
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
        <div className="flex gap-2">
          <button type="button" className="btn-outline btn-sm" onClick={markAll}>Mark all read</button>
          <Link href="/dashboard" className="btn-ghost btn-sm">Dashboard</Link>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        {items.map((n) => (
          <div key={n.id} className={`card p-4 ${n.isRead ? "opacity-70" : "border-brand-200"}`}>
            <p className="font-semibold text-brand-900">{n.title}</p>
            <p className="text-sm text-slate-600">{n.body}</p>
            <p className="mt-1 text-xs text-slate-400">{formatDate(n.createdAt)}</p>
          </div>
        ))}
        {items.length === 0 && !error && (
          <p className="card p-8 text-center text-slate-500">No notifications yet</p>
        )}
      </div>
    </div>
  );
}
