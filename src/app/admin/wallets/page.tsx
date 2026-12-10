"use client";

import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/utils";

type W = {
  id: string; userId: string; balance: number;
  user: { firstName: string; lastName: string; email?: string | null; phone?: string | null };
};

export default function AdminWalletsPage() {
  const [wallets, setWallets] = useState<W[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");

  function load(query = "") {
    fetch(`/api/admin/wallets${query ? `?q=${encodeURIComponent(query)}` : ""}`)
      .then((r) => r.json())
      .then((d) => { if (d.error) setError(d.error); else setWallets(d.wallets || []); });
  }

  useEffect(() => { load(); }, []);

  async function adjust(userId: string, type: "credit" | "debit") {
    const amountStr = window.prompt(`Amount (₦) to ${type}`);
    if (!amountStr) return;
    const amount = Number(amountStr);
    if (!amount || amount <= 0) return;
    const reason = window.prompt("Reason (required)") || "";
    if (reason.trim().length < 3) { setError("Reason must be at least 3 characters"); return; }
    setError(""); setMsg("");
    const res = await fetch("/api/admin/wallets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, amount, type, reason: reason.trim() }),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed"); return; }
    setMsg(`Wallet ${type} applied.`);
    load(q);
  }

  return (
    <div>
      <h1 className="section-title mb-2">Wallets</h1>
      <p className="mb-4 text-sm text-slate-500">Search customers and credit or debit with a reason</p>
      <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); load(q); }}>
        <input className="input max-w-xs" placeholder="Search name, email, phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <button type="submit" className="btn-outline btn-sm">Search</button>
      </form>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      {msg && <p className="mb-3 text-sm text-emerald-700">{msg}</p>}
      <div className="space-y-2">
        {wallets.map((w) => (
          <div key={w.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p className="font-semibold text-brand-900">{w.user.firstName} {w.user.lastName}</p>
              <p className="text-slate-500">{w.user.email || w.user.phone}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-brand-800">{formatNaira(w.balance)}</span>
              <button type="button" className="btn-primary btn-sm" onClick={() => adjust(w.userId, "credit")}>Credit</button>
              <button type="button" className="btn-outline btn-sm" onClick={() => adjust(w.userId, "debit")}>Debit</button>
            </div>
          </div>
        ))}
        {wallets.length === 0 && <p className="card p-6 text-center text-sm text-slate-500">No wallets found.</p>}
      </div>
    </div>
  );
}
