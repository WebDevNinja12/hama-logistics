"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";

type Row = { id: string; kind: string; title: string; status: string; amount?: number; href: string; date?: string };

export default function OrdersPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [sales, rentals, shipments, flights, tickets] = await Promise.all([
          fetch("/api/sales").then((r) => r.json()).catch(() => ({})),
          fetch("/api/rentals").then((r) => r.json()).catch(() => ({})),
          fetch("/api/shipments").then((r) => r.json()).catch(() => ({})),
          fetch("/api/flights").then((r) => r.json()).catch(() => ({})),
          fetch("/api/tickets").then((r) => r.json()).catch(() => ({})),
        ]);
        const out: Row[] = [];
        for (const o of sales.orders || sales.sales || []) {
          out.push({
            id: o.id, kind: "Purchase",
            title: o.vehicle ? `${o.vehicle.make || ""} ${o.vehicle.model || ""}`.trim() : "Vehicle order",
            status: o.status, amount: Number(o.totalAmount || o.amount || 0),
            href: "/dashboard/purchases", date: o.createdAt,
          });
        }
        for (const b of rentals.bookings || []) {
          out.push({
            id: b.id, kind: "Rental",
            title: b.vehicle ? `${b.vehicle.make} ${b.vehicle.model}` : "Car rental",
            status: b.status, amount: Number(b.totalAmount || 0),
            href: "/dashboard/rentals", date: b.createdAt || b.pickupAt,
          });
        }
        for (const s of shipments.shipments || []) {
          out.push({
            id: s.id, kind: "Shipment", title: s.trackingNumber || "Shipment",
            status: s.status, amount: s.amount != null ? Number(s.amount) : undefined,
            href: "/dashboard/shipments", date: s.createdAt,
          });
        }
        for (const f of flights.bookings || []) {
          out.push({
            id: f.id, kind: "Flight", title: `${f.origin} → ${f.destination}`,
            status: f.status, amount: Number(f.totalAmount || 0),
            href: "/dashboard/flights", date: f.createdAt || f.departDate,
          });
        }
        for (const t of tickets.tickets || []) {
          out.push({
            id: t.id, kind: "Ticket",
            title: t.schedule ? `${t.schedule.origin} → ${t.schedule.destination}` : "Ticket",
            status: t.status, amount: Number(t.price || 0),
            href: "/dashboard/tickets", date: t.createdAt,
          });
        }
        setRows(out);
      } catch {
        setError("Could not load orders");
      }
    }
    load();
  }, []);

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-title">Orders</h1>
        <Link href="/dashboard" className="btn-ghost btn-sm">Dashboard</Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        {rows.map((r) => (
          <Link key={`${r.kind}-${r.id}`} href={r.href} className="card block p-4 hover:border-brand-200">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase text-brand-600">{r.kind}</p>
                <p className="font-semibold text-brand-900">{r.title}</p>
                <p className="text-xs text-slate-500">{r.status.replace(/_/g, " ")}{r.date ? ` · ${formatDate(r.date)}` : ""}</p>
              </div>
              {r.amount != null && <p className="font-medium">{formatNaira(r.amount)}</p>}
            </div>
          </Link>
        ))}
        {rows.length === 0 && !error && <p className="card p-8 text-center text-slate-500">No orders yet</p>}
      </div>
    </div>
  );
}
