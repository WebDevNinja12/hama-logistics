"use client";

import { useEffect, useState } from "react";
import { SERVICE_LABELS, type ServiceKey, DEFAULT_SERVICES } from "@/lib/services";

const KEYS = Object.keys(SERVICE_LABELS) as ServiceKey[];

export default function AdminSettingsPage() {
  const [bank, setBank] = useState({ bankName: "", accountName: "", accountNumber: "" });
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/settings/bank").then((r) => r.json()),
      fetch("/api/admin/settings/services").then((r) => r.json()),
    ]).then(([b, s]) => {
      if (b.bank) setBank(b.bank);
      if (s.services) setServices(s.services);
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
      setMsg("Service availability updated.");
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
        <p className="mt-1 text-sm text-slate-500">Bank details and which services customers can book</p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {msg && <p className="text-sm text-emerald-700">{msg}</p>}
      <section className="card max-w-lg space-y-4 p-6">
        <h2 className="font-semibold text-brand-900">Available services</h2>
        <p className="text-sm text-slate-500">Turn modules on or off for the public site.</p>
        <ul className="space-y-3">
          {KEYS.map((key) => (
            <li key={key} className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0">
              <span className="text-sm font-medium text-brand-900">{SERVICE_LABELS[key]}</span>
              <button
                type="button"
                role="switch"
                aria-checked={services[key]}
                onClick={() => setServices((s) => ({ ...s, [key]: !s[key] }))}
                className={`relative h-7 w-12 rounded-full transition ${services[key] ? "bg-brand-600" : "bg-slate-300"}`}
              >
                <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition ${services[key] ? "left-5" : "left-0.5"}`} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn-primary" disabled={loading} onClick={saveServices}>Save services</button>
      </section>
      <section>
        <h2 className="mb-3 font-semibold text-brand-900">Bank account (transfer payments)</h2>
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
