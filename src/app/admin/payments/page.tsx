"use client";

import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type Payment = {
  id: string;
  reference: string;
  amount: number | string;
  status: string;
  description?: string | null;
  proofUrl?: string | null;
  createdAt: string;
  user?: { firstName: string; lastName: string; email?: string | null; phone?: string | null };
};

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  function load() {
    fetch("/api/admin/payments")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setPayments(d.payments || []);
      })
      .catch(() => setError("Could not load payments"));
  }

  useEffect(() => { load(); }, []);

  async function approve(id: string) {
    setBusy(id);
    setError("");
    try {
      const res = await fetch(`/api/payments/${id}/approve`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Approve failed");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Approve failed");
    } finally {
      setBusy(null);
    }
  }

  async function reject(id: string) {
    const reason = window.prompt("Reason for rejection");
    if (!reason || reason.trim().length < 3) return;
    setBusy(id);
    setError("");
    try {
      const res = await fetch(`/api/payments/${id}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reject failed");
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Reject failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div>
      <h1 className="section-title mb-2">Pending payments</h1>
      <p className="mb-6 text-sm text-slate-500">Review bank-transfer proofs and approve or reject</p>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {payments.map((p) => (
          <div key={p.id} className="card p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-brand-900">{formatNaira(Number(p.amount))} · {p.reference}</p>
                <p className="text-sm text-slate-600">{p.description || "Payment"}</p>
                <p className="text-xs text-slate-400">
                  {p.user ? `${p.user.firstName} ${p.user.lastName}` : "Customer"} · {formatDate(p.createdAt)}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" className="btn-primary btn-sm" disabled={busy === p.id} onClick={() => approve(p.id)}>Approve</button>
                <button type="button" className="btn-outline btn-sm" disabled={busy === p.id} onClick={() => reject(p.id)}>Reject</button>
              </div>
            </div>
            {p.proofUrl && (
              <a href={p.proofUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline">
                View proof
              </a>
            )}
          </div>
        ))}
        {payments.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No payments awaiting confirmation.</p>
        )}
      </div>
    </div>
  );
}
