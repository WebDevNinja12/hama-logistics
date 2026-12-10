"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Menu,
  X,
  Truck,
  ChevronDown,
  ShoppingBag,
  Car,
  Plane,
  Ticket,
  Bike,
  Package,
} from "lucide-react";
import type { EnabledServices } from "@/lib/services-catalog";
import { DEFAULT_ENABLED_SERVICES } from "@/lib/services-catalog";

const allServiceLinks = [
  { id: "vehicles" as const, href: "/vehicles", label: "Buy a vehicle", icon: ShoppingBag },
  { id: "rentals" as const, href: "/rentals", label: "Rent a car", icon: Car },
  { id: "flights" as const, href: "/flights", label: "Flights", icon: Plane },
  { id: "tickets" as const, href: "/tickets", label: "Tickets", icon: Ticket },
  { id: "rides" as const, href: "/rides", label: "E-bike", icon: Bike },
  { id: "shipments" as const, href: "/track", label: "Ship goods", icon: Package },
];

const links = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/faq", label: "FAQ" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [enabled, setEnabled] = useState<EnabledServices>(DEFAULT_ENABLED_SERVICES);

  useEffect(() => {
    fetch("/api/settings/services")
      .then((r) => r.json())
      .then((d) => {
        if (d.enabled) setEnabled(d.enabled);
      })
      .catch(() => {});
  }, []);

  const serviceLinks = allServiceLinks.filter((s) => enabled[s.id] !== false);

  return (
    <header className="sticky top-0 z-50 border-b border-surface-border bg-white/95 backdrop-blur">
      <div className="container-app flex h-16 items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-primary">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Truck className="h-5 w-5" aria-hidden />
          </span>
          <span className="hidden sm:inline">Hama Logistics</span>
          <span className="sm:hidden">Hama</span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-brand-800">
              {l.label}
            </Link>
          ))}
          <div className="relative">
            <button
              type="button"
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-brand-800"
              onClick={() => setServicesOpen((v) => !v)}
              aria-expanded={servicesOpen}
            >
              Services <ChevronDown className="h-4 w-4" aria-hidden />
            </button>
            {servicesOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-xl border border-slate-100 bg-white p-2 shadow-lg">
                {serviceLinks.map((s) => (
                  <Link
                    key={s.href}
                    href={s.href}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-brand-50"
                    onClick={() => setServicesOpen(false)}
                  >
                    <s.icon className="h-4 w-4 text-brand-600" aria-hidden />
                    {s.label}
                  </Link>
                ))}
                <Link href="/services" className="mt-1 block rounded-lg px-3 py-2 text-xs font-semibold text-brand-600 hover:bg-brand-50" onClick={() => setServicesOpen(false)}>
                  All services →
                </Link>
              </div>
            )}
          </div>
          {enabled.shipments !== false && (
            <Link href="/track" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
              Track
            </Link>
          )}
          <Link href="/dashboard" className="btn-ghost btn-sm ml-1">Account</Link>
          <Link href="/login" className="btn-primary btn-sm ml-1">Sign in</Link>
        </nav>

        <button type="button" className="rounded-lg p-2 text-slate-600 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-100 bg-white px-4 py-3 lg:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="block rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700" onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <p className="mt-2 px-3 text-xs font-semibold uppercase text-slate-400">Services</p>
          {serviceLinks.map((s) => (
            <Link key={s.href} href={s.href} className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-slate-700" onClick={() => setOpen(false)}>
              <s.icon className="h-4 w-4 text-brand-600" aria-hidden />
              {s.label}
            </Link>
          ))}
          {enabled.shipments !== false && (
            <Link href="/track" className="block rounded-lg px-3 py-2.5 text-sm font-medium" onClick={() => setOpen(false)}>Track shipment</Link>
          )}
          <Link href="/dashboard" className="btn-outline mt-2 w-full" onClick={() => setOpen(false)}>Account</Link>
          <Link href="/login" className="btn-primary mt-2 w-full" onClick={() => setOpen(false)}>Sign in</Link>
        </div>
      )}
    </header>
  );
}
