"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";

type Payment = {
  id: string;
  reference: string;
  amount: number;
  method: string;
  status: string;
  description: string | null;
  proofUrl: string | null;
  rejectionReason: string | null;
  qrCode: string | null;
  createdAt: string;
};

const statusStyle: Record<string, string> = {
  SUCCESS: "bg-emerald-100 text-emerald-800",
  AWAITING_PROOF: "bg-amber-100 text-amber-900",
  PENDING: "bg-slate-100 text-slate-700",
  FAILED: "bg-red-100 text-red-800",
  REFUNDED: "bg-blue-100 text-blue-800",
};

export default function PaymentsHistoryPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const [reuploadId, setReuploadId] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/payments/mine");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to load");
      return;
    }
    setPayments(data.payments || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Payments</h1>
          <p className="text-sm text-slate-500">History, proofs and receipts</p>
        </div>
        <Link href="/dashboard" className="btn-ghost btn-sm">← Dashboard</Link>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="space-y-3">
        {payments.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No payments yet</p>
        )}
        {payments.map((p) => (
          <div key={p.id} className="card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold text-brand-700">{p.reference}</p>
                <p className="mt-0.5 font-semibold text-brand-900">{formatNaira(p.amount)}</p>
                <p className="text-sm text-slate-500">{p.description}</p>
                <p className="text-xs text-slate-400">{formatDate(p.createdAt)} · {p.method}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle[p.status] || statusStyle.PENDING}`}>
                {p.status.replace(/_/g, " ")}
              </span>
            </div>
            {p.rejectionReason && (
              <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">Rejected: {p.rejectionReason}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {p.proofUrl && (
                <a href={p.proofUrl} target="_blank" rel="noreferrer" className="btn-outline btn-sm">View proof</a>
              )}
              {p.status === "SUCCESS" && (
                <Link href={`/receipts/${p.reference}`} className="btn-outline btn-sm">Receipt</Link>
              )}
              {(p.status === "FAILED" || (p.status === "AWAITING_PROOF" && !p.proofUrl)) && (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => setReuploadId(reuploadId === p.id ? null : p.id)}
                >
                  {reuploadId === p.id ? "Cancel" : "Upload proof"}
                </button>
              )}
            </div>
            {reuploadId === p.id && (
              <div className="mt-4">
                <ReuploadProof paymentId={p.id} onDone={() => { setReuploadId(null); load(); }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function ReuploadProof({ paymentId, onDone }: { paymentId: string; onDone: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    fd.set("paymentId", paymentId);
    try {
      const res = await fetch("/api/payments/proof", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
      <input name="file" type="file" accept="image/*,application/pdf" required className="input" />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" className="btn-primary btn-sm" disabled={loading}>
        {loading ? "Uploading..." : "Submit proof"}
      </button>
    </form>
  );
}
