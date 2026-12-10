"use client";

import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/utils";

type Wallet = {
  id: string;
  userId: string;
  balance: number;
  user?: { firstName: string; lastName: string; email?: string | null };
};

export default function AdminWalletsPage() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState("");
  const [amount, setAmount] = useState(0);
  const [reason, setReason] = useState("");
  const [type, setType] = useState<"credit" | "debit">("credit");

  function load() {
    fetch("/api/admin/wallets")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setWallets(d.wallets || []);
      });
  }
  useEffect(() => {
    load();
  }, []);

  async function adjust(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/admin/wallets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, amount: Number(amount), type, reason }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Failed");
    else {
      setReason("");
      setAmount(0);
      load();
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="section-title">Wallets</h1>
        <p className="text-sm text-slate-500">Manual credit / debit with reason (logged)</p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <form onSubmit={adjust} className="card grid max-w-xl gap-3 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">Customer user ID</label>
          <input className="input" required value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="Click a wallet below to fill" />
        </div>
        <div>
          <label className="label">Amount (₦)</label>
          <input type="number" className="input" required min={1} value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} />
        </div>
        <div>
          <label className="label">Type</label>
          <select className="input" value={type} onChange={(e) => setType(e.target.value as "credit" | "debit")}>
            <option value="credit">Credit</option>
            <option value="debit">Debit</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label className="label">Reason</label>
          <input className="input" required minLength={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <button type="submit" className="btn-primary sm:col-span-2">Apply adjustment</button>
      </form>
      <div className="space-y-2">
        {wallets.map((w) => (
          <button
            key={w.id}
            type="button"
            className="card flex w-full items-center justify-between p-4 text-left text-sm hover:bg-slate-50"
            onClick={() => setUserId(w.userId)}
          >
            <span>
              {w.user ? `${w.user.firstName} ${w.user.lastName}` : w.userId}
              <span className="ml-2 text-xs text-slate-400">{w.user?.email}</span>
            </span>
            <span className="font-bold text-brand-800">{formatNaira(w.balance)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
