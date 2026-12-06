"use client";
import { useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

export default function AdminShipmentsPage() {
  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/admin/shipments").then((r) => r.json()).then((d) => {
      if (d.error) setError(d.error); else setRows(d.shipments || []);
    }).catch(() => setError("Failed to load"));
  }, []);
  return (
    <div>
      <h1 className="section-title mb-6">Shipments</h1>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        {rows.map((s) => (
          <div key={String(s.id)} className="card p-4 text-sm">
            <p className="font-semibold">{String(s.trackingNumber || s.id)}</p>
            <p className="text-slate-600">{String(s.status)} · {s.createdAt ? formatDate(String(s.createdAt)) : ""}</p>
          </div>
        ))}
        {rows.length === 0 && !error && <p className="text-sm text-slate-500">No shipments yet.</p>}
      </div>
    </div>
  );
}
