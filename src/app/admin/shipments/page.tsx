"use client";

import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type Shipment = {
  id: string; trackingNumber: string; status: string; pickupAddress: string;
  deliveryAddress: string; estimatedPrice: number; createdAt: string;
  user?: { firstName: string; lastName: string };
};

const STATUSES = ["ORDER_PLACED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"];

export default function AdminShipmentsPage() {
  const [items, setItems] = useState<Shipment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  function load() {
    fetch("/api/admin/shipments").then((r) => r.json()).then((d) => {
      if (d.error) setError(d.error); else setItems(d.shipments || []);
    }).catch(() => setError("Could not load shipments"));
  }

  useEffect(() => { load(); }, []);

  async function updateStatus(id: string, status: string) {
    setBusy(id); setError("");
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
    } finally { setBusy(null); }
  }

  return (
    <div>
      <h1 className="section-title mb-2">Shipments</h1>
      <p className="mb-6 text-sm text-slate-500">Update delivery status for customer tracking</p>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {items.map((s) => (
          <div key={s.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-semibold text-brand-700">{s.trackingNumber}</p>
                <p className="text-sm text-slate-600">{s.user ? `${s.user.firstName} ${s.user.lastName}` : "Customer"} · {formatNaira(s.estimatedPrice)}</p>
                <p className="mt-1 text-xs text-slate-500">{s.pickupAddress} → {s.deliveryAddress}</p>
                <p className="text-xs text-slate-400">{formatDate(s.createdAt)}</p>
              </div>
              <select className="input w-auto text-sm" value={s.status} disabled={busy === s.id} onChange={(e) => updateStatus(s.id, e.target.value)}>
                {STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, " ")}</option>)}
              </select>
            </div>
          </div>
        ))}
        {items.length === 0 && !error && <p className="card p-6 text-center text-sm text-slate-500">No shipments yet.</p>}
      </div>
    </div>
  );
}
