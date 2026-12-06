"use client";
import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type B = { id: string; status: string; pickupAt: string; dropoffAt: string; totalAmount: number; user: { firstName: string; lastName: string }; vehicle: { make: string; model: string; year: number } };

export default function AdminRentalsPage() {
  const [rows, setRows] = useState<B[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/admin/rentals").then((r) => r.json()).then((d) => {
      if (d.error) setError(d.error); else setRows(d.bookings || []);
    }).catch(() => setError("Failed to load"));
  }, []);
  return (
    <div>
      <h1 className="section-title mb-6">Rental bookings</h1>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        {rows.map((b) => (
          <div key={b.id} className="card p-4 text-sm">
            <p className="font-semibold">{b.vehicle.make} {b.vehicle.model} ({b.vehicle.year})</p>
            <p className="text-slate-600">{b.user.firstName} {b.user.lastName} · {b.status} · {formatNaira(b.totalAmount)}</p>
            <p className="text-xs text-slate-400">{formatDate(b.pickupAt)} → {formatDate(b.dropoffAt)}</p>
          </div>
        ))}
        {rows.length === 0 && !error && <p className="text-sm text-slate-500">No rental bookings yet.</p>}
      </div>
    </div>
  );
}
