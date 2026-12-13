"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Shipment = {
  id: string;
  trackingNumber: string;
  status: string;
  pickupAddress: string;
  deliveryAddress: string;
  estimatedPrice: number | string;
  finalPrice?: number | string | null;
  createdAt: string;
};

export default function CustomerShipmentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  function load() {
    fetch("/api/shipments")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setShipments(d.shipments || []);
      })
      .catch(() => setError("Could not load shipments"));
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/shipments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pickupAddress: fd.get("pickupAddress"),
          deliveryAddress: fd.get("deliveryAddress"),
          itemType: fd.get("itemType") || "Parcel",
          weightKg: Number(fd.get("weightKg") || 1),
          speed: fd.get("speed") || "STANDARD",
          insured: fd.get("insured") === "on",
          notes: fd.get("notes") || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      setShowForm(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">My shipments</h1>
          <p className="text-sm text-slate-500">Book cargo and track delivery</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary btn-sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? "Cancel" : "New shipment"}
          </button>
          <Link href="/track" className="btn-outline btn-sm">Track</Link>
        </div>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      {showForm && (
        <form onSubmit={onCreate} className="card mb-8 grid gap-3 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Pickup address</label>
            <input name="pickupAddress" className="input" required />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Delivery address</label>
            <input name="deliveryAddress" className="input" required />
          </div>
          <div>
            <label className="label">Item type</label>
            <input name="itemType" className="input" defaultValue="Parcel" />
          </div>
          <div>
            <label className="label">Weight (kg)</label>
            <input name="weightKg" type="number" step="0.1" min="0.1" className="input" defaultValue={1} required />
          </div>
          <div>
            <label className="label">Speed</label>
            <select name="speed" className="input">
              <option value="STANDARD">Standard</option>
              <option value="EXPRESS">Express</option>
              <option value="SAME_DAY">Same day</option>
            </select>
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="insured" /> Insured
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Notes</label>
            <textarea name="notes" className="input min-h-[60px]" />
          </div>
          <div className="sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Creating..." : "Create shipment"}
            </button>
          </div>
        </form>
      )}

      {payId && (
        <div className="mb-6 max-w-lg">
          <BankTransferCheckout
            amountNgn={payAmount}
            description="Shipment payment"
            shipmentId={payId}
            onComplete={() => {
              setPayId(null);
              load();
            }}
          />
        </div>
      )}

      <div className="space-y-3">
        {shipments.map((s) => (
          <div key={s.id} className="card flex flex-wrap items-start justify-between gap-3 p-4">
            <div>
              <p className="font-mono text-xs font-semibold text-brand-700">{s.trackingNumber}</p>
              <p className="font-medium text-brand-900">{s.status.replace(/_/g, " ")}</p>
              <p className="text-sm text-slate-600">{s.pickupAddress} → {s.deliveryAddress}</p>
              <p className="text-xs text-slate-400">{formatDate(s.createdAt)}</p>
              <p className="mt-1 text-sm font-medium">{formatNaira(Number(s.finalPrice ?? s.estimatedPrice))}</p>
            </div>
            <div className="flex gap-2">
              <Link href="/track" className="btn-outline btn-sm">Track</Link>
              {!s.finalPrice && (
                <button
                  type="button"
                  className="btn-primary btn-sm"
                  onClick={() => {
                    setPayId(s.id);
                    setPayAmount(Number(s.estimatedPrice));
                  }}
                >
                  Pay
                </button>
              )}
            </div>
          </div>
        ))}
        {shipments.length === 0 && !error && (
          <p className="card p-6 text-center text-sm text-slate-500">No shipments yet.</p>
        )}
      </div>
    </div>
  );
}
