"use client";

import { useCallback, useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";
import StatusBadge from "@/components/ui/StatusBadge";

type Shipment = {
  id: string;
  trackingNumber: string;
  status: string;
  originCity?: string;
  destinationCity?: string;
  estimatedPrice: number;
  finalPrice: number | null;
  createdAt: string;
  user?: { firstName: string; lastName: string; email?: string | null };
};

const STATUSES = [
  "ORDER_PLACED",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;

export default function AdminShipmentsPage() {
  const [rows, setRows] = useState<Shipment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/shipments");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to load");
      return;
    }
    setError("");
    setRows(data.shipments || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(id: string, status: string) {
    setBusy(id);
    try {
      const res = await fetch("/api/admin/shipments", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="section-title">Shipments</h1>
        <p className="text-sm text-slate-500">Update status and notify customers</p>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-surface-border bg-surface-muted text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Tracking</th>
              <th className="px-4 py-3 font-semibold">Customer</th>
              <th className="px-4 py-3 font-semibold">Route</th>
              <th className="px-4 py-3 font-semibold">Amount</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Update</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No shipments yet.
                </td>
              </tr>
            )}
            {rows.map((s) => (
              <tr key={s.id} className="border-b border-surface-border last:border-0">
                <td className="px-4 py-3">
                  <p className="font-mono text-xs font-semibold">{s.trackingNumber}</p>
                  <p className="text-[11px] text-slate-400">{formatDate(s.createdAt)}</p>
                </td>
                <td className="px-4 py-3 text-xs">
                  {s.user ? `${s.user.firstName} ${s.user.lastName}` : "—"}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  {(s.originCity || "?") + " → " + (s.destinationCity || "?")}
                </td>
                <td className="px-4 py-3 text-xs">
                  {formatNaira(s.finalPrice ?? s.estimatedPrice)}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-4 py-3">
                  <select
                    className="input py-1.5 text-xs"
                    disabled={busy === s.id}
                    value={s.status}
                    onChange={(e) => updateStatus(s.id, e.target.value)}
                    aria-label="Update shipment status"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
