"use client";

import { useEffect, useState } from "react";

export default function AdminBankSettingsPage() {
  const [bank, setBank] = useState({ bankName: "", accountName: "", accountNumber: "" });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings/bank")
      .then((r) => r.json())
      .then((d) => {
        if (d.bank) setBank(d.bank);
        if (d.error) setError(d.error);
      })
      .catch(() => setError("Could not load bank settings"));
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings/bank", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bank),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setBank(data.bank);
      setMsg("Bank details saved. Customers will see these on checkout.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="section-title">Bank account settings</h1>
      <p className="mt-1 text-sm text-slate-500">Shown to customers for bank-transfer payments</p>
      <form onSubmit={onSubmit} className="card mt-6 max-w-md space-y-4 p-6">
        <div>
          <label className="label">Bank name</label>
          <input className="input" value={bank.bankName} onChange={(e) => setBank({ ...bank, bankName: e.target.value })} required />
        </div>
        <div>
          <label className="label">Account name</label>
          <input className="input" value={bank.accountName} onChange={(e) => setBank({ ...bank, accountName: e.target.value })} required />
        </div>
        <div>
          <label className="label">Account number</label>
          <input className="input" value={bank.accountNumber} onChange={(e) => setBank({ ...bank, accountNumber: e.target.value })} required />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {msg && <p className="text-sm text-emerald-700">{msg}</p>}
        <button type="submit" className="btn-primary" disabled={loading}>{loading ? "Saving..." : "Save"}</button>
      </form>
    </div>
  );
}
