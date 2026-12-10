"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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

export default function AdminVehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);

  function load() {
    setLoading(true);
    fetch("/api/admin/vehicles")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else {
          setError("");
          setVehicles(d.vehicles || []);
        }
      })
      .catch(() => setError("Could not load vehicles"))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMsg("");
    setBusy(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/admin/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          make: fd.get("make"),
          model: fd.get("model"),
          year: Number(fd.get("year")),
          price: Number(fd.get("price")),
          category: fd.get("category") || "CAR",
          condition: fd.get("condition") || "USED",
          location: fd.get("location"),
          description: fd.get("description") || undefined,
          forSale: fd.get("forSale") === "on",
          forRent: fd.get("forRent") === "on",
          rentPerDay: fd.get("rentPerDay") ? Number(fd.get("rentPerDay")) : undefined,
          imageUrl: String(fd.get("imageUrl") || "") || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      setMsg("Vehicle listed.");
      setShowForm(false);
      (e.target as HTMLFormElement).reset();
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  async function setStatus(id: string, status: string) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/vehicles/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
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
    setError("");
    try {
      const res = await fetch(`/api/admin/vehicles/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      setMsg("Vehicle removed.");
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
          <p className="text-sm text-slate-500">Add, update status, or remove sales/rental listings</p>
        </div>
        <div className="flex gap-2">
          <Link href="/vehicles" className="btn-outline btn-sm">
            Public catalogue
          </Link>
          <button type="button" className="btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancel" : "Add listing"}
          </button>
        </div>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {msg && <p className="mb-4 text-sm text-emerald-700">{msg}</p>}
      {showForm && (
        <form onSubmit={onCreate} className="card mb-8 grid gap-3 p-5 sm:grid-cols-2">
          <div>
            <label className="label">Make</label>
            <input name="make" className="input" required placeholder="Toyota" />
          </div>
          <div>
            <label className="label">Model</label>
            <input name="model" className="input" required placeholder="Corolla" />
          </div>
          <div>
            <label className="label">Year</label>
            <input name="year" type="number" className="input" required defaultValue={2020} />
          </div>
          <div>
            <label className="label">Price (₦)</label>
            <input name="price" type="number" className="input" required />
          </div>
          <div>
            <label className="label">Category</label>
            <select name="category" className="input">
              <option value="CAR">Car</option>
              <option value="BIKE">Bike</option>
              <option value="BUS">Bus</option>
              <option value="TRUCK">Truck</option>
              <option value="JET">Jet</option>
              <option value="HELICOPTER">Helicopter</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
          <div>
            <label className="label">Condition</label>
            <select name="condition" className="input">
              <option value="USED">Used</option>
              <option value="NEW">New</option>
              <option value="CERTIFIED">Certified</option>
            </select>
          </div>
          <div>
            <label className="label">Location</label>
            <input name="location" className="input" required placeholder="Lagos" />
          </div>
          <div>
            <label className="label">Image URL</label>
            <input name="imageUrl" className="input" placeholder="https://..." />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <textarea name="description" className="input min-h-[80px]" />
          </div>
          <div>
            <label className="label">Rent/day ₦</label>
            <input name="rentPerDay" type="number" className="input" />
          </div>
          <div className="flex items-end gap-4 pb-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="forSale" defaultChecked /> For sale
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="forRent" /> For rent
            </label>
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Saving..." : "Create listing"}
            </button>
          </div>
        </form>
      )}
      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      <div className="space-y-2">
        {vehicles.map((v) => (
          <div key={v.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <div>
              <p className="font-semibold text-brand-900">
                {v.make} {v.model} ({v.year})
              </p>
              <p className="text-slate-600">
                {v.category} · {v.location} · <span className="font-medium">{v.status}</span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="mr-2 font-bold text-brand-800">{formatNaira(Number(v.price))}</p>
              <select
                className="input w-auto py-1 text-xs"
                value={v.status}
                disabled={busy}
                onChange={(e) => setStatus(v.id, e.target.value)}
                aria-label="Status"
              >
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="RESERVED">RESERVED</option>
                <option value="SOLD">SOLD</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
              <button
                type="button"
                className="btn-outline btn-sm text-red-600"
                disabled={busy}
                onClick={() => remove(v.id)}
              >
                Remove
              </button>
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
