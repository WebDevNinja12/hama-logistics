"use client";

import { useEffect, useState } from "react";
import { SERVICE_META, DEFAULT_SERVICES, type ServicesConfig } from "@/lib/services-config";

export default function AdminSettingsPage() {
  const [bank, setBank] = useState({ bankName: "", accountName: "", accountNumber: "" });
  const [services, setServices] = useState<ServicesConfig>(DEFAULT_SERVICES);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/settings/bank").then((r) => r.json()),
      fetch("/api/admin/settings/services").then((r) => r.json()),
    ]).then(([b, s]) => {
      if (b.bank) setBank(b.bank);
      if (s.services) setServices({ ...DEFAULT_SERVICES, ...s.services });
      if (b.error || s.error) setError(b.error || s.error);
    });
  }, []);

  async function saveBank(e: React.FormEvent) {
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
      setMsg("Bank details saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  }

  async function saveServices() {
    setMsg("");
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings/services", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(services),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setServices(data.services);
      setMsg("Service visibility updated. Public site will show only enabled modules.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="section-title">Settings</h1>
        <p className="text-sm text-slate-500">Bank details and which services customers can use</p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      <section>
        <h2 className="mb-3 text-lg font-semibold text-brand-900">Available services</h2>
        <p className="mb-4 text-sm text-slate-500">
          Turn a module off to hide it from the public menu and homepage. Existing bookings stay in the dashboard.
        </p>
        <div className="card space-y-3 p-5">
          {SERVICE_META.map((s) => (
            <label key={s.key} className="flex cursor-pointer items-center justify-between gap-4 border-b border-slate-100 py-2 last:border-0">
              <span>
                <span className="font-medium text-brand-900">{s.label}</span>
                <span className="ml-2 text-xs text-slate-400">{s.href}</span>
              </span>
              <input
                type="checkbox"
                className="h-5 w-5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                checked={services[s.key]}
                onChange={(e) => setServices({ ...services, [s.key]: e.target.checked })}
              />
            </label>
          ))}
          <button type="button" className="btn-primary mt-2" disabled={loading} onClick={saveServices}>
            {loading ? "Saving..." : "Save services"}
          </button>
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold text-brand-900">Bank account (transfers)</h2>
        <form onSubmit={saveBank} className="card max-w-md space-y-4 p-6">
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
          <button type="submit" className="btn-primary" disabled={loading}>{loading ? "Saving..." : "Save bank details"}</button>
        </form>
      </section>
    </div>
  );
}
