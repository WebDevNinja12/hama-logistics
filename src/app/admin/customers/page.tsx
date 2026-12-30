"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/utils";

type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  role: string;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  wallet?: { balance: number | string } | null;
};

export default function AdminCustomersPage() {
  const [rows, setRows] = useState<Customer[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/admin/customers?q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to load");
      return;
    }
    setError("");
    setRows(data.customers || data.users || []);
  }, [q]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="section-title">Customers</h1>
          <p className="text-sm text-slate-500">Search and review accounts</p>
        </div>
        <input
          className="input max-w-sm"
          placeholder="Search name, email, phone"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search customers"
        />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-surface-border bg-surface-muted text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Contact</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold">Wallet</th>
              <th className="px-4 py-3 font-semibold">Joined</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                  No customers found.
                </td>
              </tr>
            )}
            {rows.map((c) => (
              <tr key={c.id} className="border-b border-surface-border last:border-0">
                <td className="px-4 py-3 font-medium text-primary">
                  {c.firstName} {c.lastName}
                </td>
                <td className="px-4 py-3 text-xs text-slate-600">
                  <div>{c.email || "—"}</div>
                  <div>{c.phone || "—"}</div>
                </td>
                <td className="px-4 py-3 text-xs">{c.role}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      c.isActive
                        ? "rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                        : "rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800"
                    }
                  >
                    {c.isActive ? "Active" : "Suspended"}
                  </span>
                  {!c.emailVerified && (
                    <span className="ml-1 text-[10px] text-amber-700">Unverified</span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs">
                  {c.wallet != null
                    ? `₦${Number(c.wallet.balance).toLocaleString("en-NG")}`
                    : "—"}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{formatDate(c.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
