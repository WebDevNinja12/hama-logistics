"use client";
import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type Booking = { id: string; origin: string; destination: string; departDate: string; status: string; totalAmount: number; airline: string | null; user: { firstName: string; lastName: string; email: string | null } };

export default function AdminFlightsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState("");
  function load() { fetch("/api/admin/flights").then((r) => r.json()).then((d) => { if (d.error) setError(d.error); else setBookings(d.bookings || []); }).catch(() => setError("Failed")); }
  useEffect(() => { load(); }, []);
  async function update(id: string, status: string) {
    const res = await fetch("/api/admin/flights", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    if (!res.ok) { const d = await res.json(); setError(d.error || "Failed"); return; }
    load();
  }
  return (
    <div>
      <h1 className="section-title mb-6">Flight requests</h1>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">{bookings.map((b) => (<div key={b.id} className="card p-4"><p className="font-semibold">{b.origin} → {b.destination}</p><p className="text-sm">{b.user.firstName} {b.user.lastName} · {formatDate(b.departDate)} · {formatNaira(b.totalAmount)} · {b.status}</p><div className="mt-3 flex gap-2"><button type="button" className="btn-primary btn-sm" onClick={() => update(b.id, "CONFIRMED")}>Confirm</button><button type="button" className="btn-outline btn-sm" onClick={() => update(b.id, "CANCELLED")}>Cancel</button></div></div>))}</div>
      {bookings.length === 0 && !error && <p className="text-sm text-slate-500">No flight requests.</p>}
    </div>
  );
}
