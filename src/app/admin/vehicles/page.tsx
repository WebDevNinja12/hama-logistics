"use client";

import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/utils";

type Vehicle = {
  id: string;
  make: string;
  model: string;
  year: number;
  price: number;
  status: string;
  category: string;
  location: string;
  forSale: boolean;
  forRent: boolean;
};

const empty = {
  category: "CAR",
  make: "",
  model: "",
  year: new Date().getFullYear(),
  price: 0,
  condition: "USED",
  location: "Lagos",
  description: "",
  status: "AVAILABLE",
  forSale: true,
  forRent: false,
  rentPerDay: undefined as number | undefined,
  imageUrl: "",
};

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/admin/vehicles")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setVehicles(d.vehicles || []);
      })
      .catch(() => setError("Could not load vehicles"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          year: Number(form.year),
          rentPerDay: form.rentPerDay ? Number(form.rentPerDay) : undefined,
          imageUrl: form.imageUrl || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      setShowForm(false);
      setForm(empty);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: string, status: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/vehicles", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Update failed");
      }
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Remove this listing permanently?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/vehicles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Delete failed");
      }
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Vehicles</h1>
          <p className="text-sm text-slate-500">Add, update status or remove catalogue listings</p>
        </div>
        <button type="button" className="btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
          {showForm ? "Cancel" : "Add listing"}
        </button>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {showForm && (
        <form onSubmit={onCreate} className="card mb-8 grid gap-3 p-5 sm:grid-cols-2">
          <div>
            <label className="label">Make</label>
            <input className="input" required value={form.make} onChange={(e) => setForm({ ...form, make: e.target.value })} />
          </div>
          <div>
            <label className="label">Model</label>
            <input className="input" required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} />
          </div>
          <div>
            <label className="label">Year</label>
            <input type="number" className="input" required value={form.year} onChange={(e) => setForm({ ...form, year: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Price (₦)</label>
            <input type="number" className="input" required value={form.price || ""} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {["CAR", "BIKE", "JET", "BUS", "TRUCK", "HELICOPTER", "OTHER"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Image URL (optional)</label>
            <input className="input" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
          </div>
          <div className="sm:col-span-2 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.forSale} onChange={(e) => setForm({ ...form, forSale: e.target.checked })} /> For sale
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.forRent} onChange={(e) => setForm({ ...form, forRent: e.target.checked })} /> For rent
            </label>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Saving..." : "Create listing"}</button>
          </div>
        </form>
      )}
      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      <div className="space-y-2">
        {vehicles.map((v) => (
          <div key={v.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p className="font-semibold text-brand-900">{v.make} {v.model} ({v.year})</p>
              <p className="text-slate-600">{v.category} · {v.location} · {v.status}</p>
              <p className="font-bold text-brand-800">{formatNaira(Number(v.price))}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <select className="input py-1 text-xs" value={v.status} disabled={busy} onChange={(e) => setStatus(v.id, e.target.value)}>
                {["AVAILABLE", "RESERVED", "SOLD", "MAINTENANCE"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <button type="button" className="btn-outline btn-sm" disabled={busy} onClick={() => remove(v.id)}>Remove</button>
            </div>
          </div>
        ))}
        {!loading && vehicles.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No vehicles yet. Use Add listing.</p>
        )}
      </div>
    </div>
  );
}
