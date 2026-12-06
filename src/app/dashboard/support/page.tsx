"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

type Ticket = { id: string; subject: string; message: string; status: string; createdAt: string };

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch("/api/support");
    const data = await res.json();
    if (res.ok) setTickets(data.tickets || []);
  }

  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setError(""); setOk("");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setOk("Ticket submitted");
      setSubject(""); setMessage("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally { setLoading(false); }
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Support</h1>
        <Link href="/dashboard" className="btn-ghost btn-sm">Dashboard</Link>
      </div>
      <form onSubmit={submit} className="card mb-8 max-w-lg space-y-3 p-6">
        <div>
          <label className="label">Subject</label>
          <input className="input" required value={subject} onChange={(e) => setSubject(e.target.value)} />
        </div>
        <div>
          <label className="label">Message</label>
          <textarea className="input min-h-[120px]" required value={message} onChange={(e) => setMessage(e.target.value)} />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {ok && <p className="text-sm text-emerald-700">{ok}</p>}
        <button type="submit" className="btn-primary" disabled={loading}>{loading ? "Sending…" : "Submit ticket"}</button>
      </form>
      <div className="space-y-2">
        {tickets.map((t) => (
          <div key={t.id} className="card p-4">
            <p className="font-semibold text-brand-900">{t.subject}</p>
            <p className="text-sm text-slate-600">{t.message}</p>
            <p className="mt-1 text-xs text-slate-400">{t.status} · {formatDate(t.createdAt)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
