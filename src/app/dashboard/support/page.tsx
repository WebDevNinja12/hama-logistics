"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

type Ticket = { id: string; subject: string; message: string; status: string; createdAt: string };

export default function SupportPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  function load() {
    fetch("/api/support")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setTickets(d.tickets || []);
      })
      .catch(() => setError("Could not load tickets"));
  }

  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setOk("");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed");
      setOk("Ticket submitted");
      setSubject("");
      setMessage("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-app py-10">
      <h1 className="section-title mb-6">Support</h1>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {ok && <p className="mb-4 text-sm text-emerald-700">{ok}</p>}
      <form onSubmit={submit} className="card mb-8 space-y-3 p-5">
        <div>
          <label className="label">Subject</label>
          <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} required minLength={3} />
        </div>
        <div>
          <label className="label">Message</label>
          <textarea className="input min-h-[120px]" value={message} onChange={(e) => setMessage(e.target.value)} required minLength={10} />
        </div>
        <button type="submit" className="btn-primary" disabled={loading}>{loading ? "Sending..." : "Submit ticket"}</button>
      </form>
      <div className="space-y-3">
        {tickets.map((t) => (
          <div key={t.id} className="card p-4">
            <p className="font-semibold">{t.subject}</p>
            <p className="text-sm text-slate-600">{t.message}</p>
            <p className="mt-1 text-xs text-slate-400">{t.status} · {formatDate(t.createdAt)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
