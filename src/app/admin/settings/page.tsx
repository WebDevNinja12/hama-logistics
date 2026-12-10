"use client";

import { useEffect, useState } from "react";
import { SERVICE_MODULES, type ServiceId, DEFAULT_ENABLED_SERVICES } from "@/lib/services-catalog";

export default function AdminSettingsPage() {
  const [bank, setBank] = useState({ bankName: "", accountName: "", accountNumber: "" });
  const [enabled, setEnabled] = useState(DEFAULT_ENABLED_SERVICES);
  const [msg, setMsg] = useState("");
  const [svcMsg, setSvcMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [svcLoading, setSvcLoading] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings/bank")
      .then((r) => r.json())
      .then((d) => {
        if (d.bank) setBank(d.bank);
        if (d.error) setError(d.error);
      })
      .catch(() => setError("Could not load bank settings"));

    fetch("/api/admin/settings/services")
      .then((r) => r.json())
      .then((d) => {
        if (d.enabled) setEnabled(d.enabled);
      })
      .catch(() => {});
  }, []);

  async function onBankSubmit(e: React.FormEvent) {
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

  async function onServicesSave() {
    setSvcMsg("");
    setError("");
    setSvcLoading(true);
    try {
      const res = await fetch("/api/admin/settings/services", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setEnabled(data.enabled);
      setSvcMsg("Service visibility updated. Public nav and home will follow these flags.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save services");
    } finally {
      setSvcLoading(false);
    }
  }

  function toggle(id: ServiceId) {
    setEnabled((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="section-title">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Bank account and which services customers can use</p>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <section>
        <h2 className="mb-3 text-lg font-semibold text-brand-900">Available services</h2>
        <p className="mb-4 text-sm text-slate-500">
          Turn modules on or off for the public site (home tiles, services menu, direct links still respect login rules).
        </p>
        <div className="card divide-y divide-slate-100 p-0">
          {SERVICE_MODULES.map((m) => (
            <label key={m.id} className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50">
              <div>
                <p className="font-medium text-brand-900">{m.label}</p>
                <p className="text-xs text-slate-500">{m.description} · {m.href}</p>
              </div>
              <input
                type="checkbox"
                className="h-5 w-5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                checked={Boolean(enabled[m.id])}
                onChange={() => toggle(m.id)}
              />
            </label>
          ))}
        </div>
        {svcMsg && <p className="mt-3 text-sm text-emerald-700">{svcMsg}</p>}
        <button type="button" className="btn-primary mt-4" disabled={svcLoading} onClick={onServicesSave}>
          {svcLoading ? "Saving..." : "Save service visibility"}
        </button>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-brand-900">Bank account</h2>
        <p className="mb-4 text-sm text-slate-500">Shown to customers for bank-transfer payments</p>
        <form onSubmit={onBankSubmit} className="card max-w-md space-y-4 p-6">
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
          {msg && <p className="text-sm text-emerald-700">{msg}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Saving..." : "Save bank details"}
          </button>
        </form>
      </section>
    </div>
  );
}
