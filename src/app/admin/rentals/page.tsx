"use client";

import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type Booking = {
  id: string;
  status: string;
  pickupAt: string;
  dropoffAt: string;
  totalAmount: number;
  vehicle?: { make: string; model: string; year: number };
  user?: { firstName: string; lastName: string };
};

const STATUSES = ["PENDING", "PENDING_PAYMENT", "PAID", "CONFIRMED", "ACTIVE", "COMPLETED", "RETURNED", "CANCELLED"];

export default function AdminRentalsPage() {
  const [rows, setRows] = useState<Booking[]>([]);
  const [error, setError] = useState("");

  function load() {
    fetch("/api/admin/rentals")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setRows(d.bookings || []);
      });
  }
  useEffect(() => {
    load();
  }, []);

  async function setStatus(id: string, status: string) {
    const res = await fetch("/api/admin/rentals", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      const d = await res.json();
      setError(d.error || "Failed");
      return;
    }
    load();
  }

  return (
    <div>
      <h1 className="section-title mb-2">Rental bookings</h1>
      <p className="mb-6 text-sm text-slate-500">Confirm, mark active (picked up), complete or cancel</p>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {rows.map((b) => (
          <div key={b.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold text-brand-900">
                {b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : "Vehicle"} · {formatNaira(b.totalAmount)}
              </p>
              <p className="text-sm text-slate-600">
                {formatDate(b.pickupAt)} → {formatDate(b.dropoffAt)} · {b.status.replace(/_/g, " ")}
              </p>
              <p className="text-xs text-slate-400">{b.user ? `${b.user.firstName} ${b.user.lastName}` : ""}</p>
            </div>
            <select className="input max-w-[180px] py-1 text-sm" value={b.status} onChange={(e) => setStatus(b.id, e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace(/_/g, " ")}</option>
              ))}
            </select>
          </div>
        ))}
        {rows.length === 0 && <p className="card p-6 text-center text-sm text-slate-500">No rental bookings.</p>}
      </div>
    </div>
  );
}
