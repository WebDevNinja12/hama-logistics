"use client";
import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type C = { id: string; firstName: string; lastName: string; email: string | null; phone: string | null; isActive: boolean; walletBalance: number; createdAt: string };

export default function AdminCustomersPage() {
  const [rows, setRows] = useState<C[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/admin/customers").then((r) => r.json()).then((d) => {
      if (d.error) setError(d.error); else setRows(d.customers || []);
    }).catch(() => setError("Failed to load"));
  }, []);
  return (
    <div>
      <h1 className="section-title mb-6">Customers</h1>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        {rows.map((c) => (
          <div key={c.id} className="card flex flex-wrap justify-between gap-2 p-4 text-sm">
            <div>
              <p className="font-semibold">{c.firstName} {c.lastName}</p>
              <p className="text-slate-600">{c.email || c.phone}</p>
              <p className="text-xs text-slate-400">{formatDate(c.createdAt)} · {c.isActive ? "Active" : "Suspended"}</p>
            </div>
            <p className="font-medium">{formatNaira(c.walletBalance)}</p>
          </div>
        ))}
        {rows.length === 0 && !error && <p className="text-sm text-slate-500">No customers yet.</p>}
      </div>
    </div>
  );
}
