"use client";

import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type Shipment = {
  id: string;
  trackingNumber: string;
  status: string;
  pickupAddress: string;
  deliveryAddress: string;
  estimatedPrice: number;
  createdAt: string;
  user?: { firstName: string; lastName: string };
};

const STATUSES = ["ORDER_PLACED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export default function AdminShipmentsPage() {
  const [rows, setRows] = useState<Shipment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  function load() {
    fetch("/api/admin/shipments")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setRows(d.shipments || []);
      })
      .catch(() => setError("Could not load shipments"));
  }

  useEffect(() => {
    load();
  }, []);

  async function updateStatus(id: string, status: string) {
    setBusy(id);
    setError("");
    try {
      const res = await fetch("/api/admin/shipments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <h1 className="section-title mb-2">Shipments</h1>
      <p className="mb-6 text-sm text-slate-500">Update delivery status — customers see the timeline on Track</p>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {rows.map((s) => (
          <div key={s.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-xs font-semibold text-brand-700">{s.trackingNumber}</p>
                <p className="font-semibold text-brand-900">{s.status.replace(/_/g, " ")}</p>
                <p className="text-sm text-slate-600">{s.pickupAddress} → {s.deliveryAddress}</p>
                <p className="text-xs text-slate-400">
                  {s.user ? `${s.user.firstName} ${s.user.lastName}` : "Customer"} · {formatDate(s.createdAt)} · {formatNaira(s.estimatedPrice)}
                </p>
              </div>
              <select
                className="input max-w-[200px] py-1 text-sm"
                value={s.status}
                disabled={busy === s.id}
                onChange={(e) => updateStatus(s.id, e.target.value)}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>{st.replace(/_/g, " ")}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
        {rows.length === 0 && !error && <p className="card p-6 text-center text-sm text-slate-500">No shipments yet.</p>}
      </div>
    </div>
  );
}
