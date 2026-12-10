"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  Package,
  Plane,
  Ticket,
  Bike,
  Users,
  Settings,
  Car,
} from "lucide-react";

type Stats = {
  pendingPayments: number;
  customers: number;
  activeRides: number;
};

const links = [
  { href: "/admin/payments", label: "Pending payments", icon: CreditCard, desc: "Approve or reject bank proofs" },
  { href: "/admin/shipments", label: "Shipments", icon: Package, desc: "Track and update deliveries" },
  { href: "/admin/vehicles", label: "Vehicles", icon: Car, desc: "Sales listings and status" },
  { href: "/admin/flights", label: "Flights", icon: Plane, desc: "Quotes and e-tickets" },
  { href: "/admin/tickets", label: "Tickets & routes", icon: Ticket, desc: "Schedules and QR validate" },
  { href: "/admin/rides", label: "E-bikes", icon: Bike, desc: "Fleet, stations, force-end" },
  { href: "/admin/customers", label: "Customers", icon: Users, desc: "Accounts and wallets" },
  { href: "/admin/settings", label: "Settings", icon: Settings, desc: "Bank account details" },
];

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<Stats>({ pendingPayments: 0, customers: 0, activeRides: 0 });

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/payments").then((r) => r.json()).catch(() => ({})),
      fetch("/api/admin/customers").then((r) => r.json()).catch(() => ({})),
      fetch("/api/admin/ebikes").then((r) => r.json()).catch(() => ({})),
    ]).then(([pay, cust, bikes]) => {
      const pending = (pay.payments || pay.pending || []).length || pay.count || 0;
      setStats({
        pendingPayments: typeof pending === "number" ? pending : 0,
        customers: (cust.customers || []).length || 0,
        activeRides: (bikes.activeRides || []).length || 0,
      });
    });
  }, []);

  const kpis = [
    { label: "Pending payments", value: String(stats.pendingPayments), href: "/admin/payments" },
    { label: "Customers", value: String(stats.customers), href: "/admin/customers" },
    { label: "Active e-bike rides", value: String(stats.activeRides), href: "/admin/rides" },
    { label: "Staff tools", value: "Ready", href: "/admin/settings" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-brand-900">Admin overview</h1>
        <p className="text-sm text-slate-500">Operations queue and module shortcuts</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="card p-4 transition hover:shadow-soft">
            <p className="text-xs font-medium uppercase text-slate-500">{k.label}</p>
            <p className="mt-1 text-2xl font-bold text-brand-900">{k.value}</p>
          </Link>
        ))}
      </div>
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">Modules</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="card flex gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <item.icon className="h-5 w-5" aria-hidden />
              </div>
              <div>
                <p className="font-semibold text-brand-900">{item.label}</p>
                <p className="text-xs text-slate-500">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
