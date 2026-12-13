"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Order = {
  id: string;
  status: string;
  totalAmount: number;
  depositAmount: number | null;
  isInstallment: boolean;
  createdAt: string;
  vehicle: {
    id: string;
    make: string;
    model: string;
    year: number;
    image: string | null;
  };
};

export default function PurchasesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  function load() {
    fetch("/api/sales")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setOrders(d.orders || []);
      })
      .catch(() => setError("Could not load purchases"));
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Purchases</h1>
          <p className="text-sm text-slate-500">Vehicle sale orders</p>
        </div>
        <Link href="/vehicles" className="btn-primary btn-sm">
          Browse vehicles
        </Link>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {payId && (
        <div className="mb-6 max-w-lg">
          <BankTransferCheckout
            amountNgn={payAmount}
            description="Vehicle purchase payment"
            saleOrderId={payId}
            onComplete={() => {
              setPayId(null);
              load();
            }}
          />
        </div>
      )}
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <p className="font-semibold text-brand-900">
                {o.vehicle.year} {o.vehicle.make} {o.vehicle.model}
              </p>
              <p className="text-sm text-slate-600">
                {o.status.replace(/_/g, " ")}
                {o.isInstallment ? " · installment" : ""}
              </p>
              <p className="text-xs text-slate-400">{formatDate(o.createdAt)}</p>
              <p className="mt-1 font-medium">{formatNaira(o.totalAmount)}</p>
            </div>
            {o.status === "PENDING_PAYMENT" && (
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={() => {
                  setPayId(o.id);
                  setPayAmount(Number(o.depositAmount ?? o.totalAmount));
                }}
              >
                Pay now
              </button>
            )}
          </div>
        ))}
        {orders.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No purchases yet.</p>
        )}
      </div>
    </div>
  );
}
