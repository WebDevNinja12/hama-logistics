"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";

type Payment = {
  reference: string;
  amount: number;
  method: string;
  status: string;
  description: string | null;
  qrCode: string | null;
  createdAt: string;
};

export default function ReceiptPage() {
  const params = useParams();
  const reference = String(params.reference || "");
  const [payment, setPayment] = useState<Payment | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!reference) return;
    fetch(`/api/payments/${encodeURIComponent(reference)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setPayment(d.payment);
      })
      .catch(() => setError("Could not load receipt"));
  }, [reference]);

  if (error) {
    return (
      <div className="container-app py-16 text-center">
        <p className="text-red-600">{error}</p>
        <Link href="/dashboard/payments" className="btn-outline mt-4 inline-flex">
          Back to payments
        </Link>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="container-app py-16 text-center text-slate-500">Loading receipt…</div>
    );
  }

  return (
    <div className="container-app py-12">
      <div className="card mx-auto max-w-md p-6 print:shadow-none">
        <p className="text-center text-xs font-semibold uppercase tracking-wide text-brand-600">
          Hama Logistics
        </p>
        <h1 className="mt-1 text-center text-xl font-bold text-brand-900">Payment receipt</h1>
        <p className="mt-1 text-center text-xs text-slate-400">
          Hama Enterprise Ng · RC 8827959
        </p>
        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Reference</dt>
            <dd className="font-mono font-semibold">{payment.reference}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Amount</dt>
            <dd className="font-bold text-brand-800">{formatNaira(payment.amount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Method</dt>
            <dd>{payment.method.replace(/_/g, " ")}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Status</dt>
            <dd className="font-semibold text-emerald-700">{payment.status}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Date</dt>
            <dd>{formatDate(payment.createdAt)}</dd>
          </div>
          {payment.description && (
            <div>
              <dt className="text-slate-500">Description</dt>
              <dd className="mt-0.5">{payment.description}</dd>
            </div>
          )}
        </dl>
        {payment.qrCode && (
          <p className="mt-6 break-all rounded-lg bg-slate-50 p-3 text-center text-[10px] text-slate-500">
            Verify: {payment.qrCode}
          </p>
        )}
        <div className="mt-6 flex justify-center gap-2 print:hidden">
          <button type="button" className="btn-outline btn-sm" onClick={() => window.print()}>
            Print
          </button>
          <Link href="/dashboard/payments" className="btn-ghost btn-sm">
            Back
          </Link>
        </div>
      </div>
    </div>
  );
}
