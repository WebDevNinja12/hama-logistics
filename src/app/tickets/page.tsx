"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatNaira, formatDate } from "@/lib/utils";
import PageBanner from "@/components/layout/PageBanner";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type RouteRow = { id: string; origin: string; destination: string; mode: string };
type Schedule = { id: string; origin: string; destination: string; mode: string; operator: string; departAt: string; arriveAt: string; availableSeats: number; price: number };

export default function PublicTicketsPage() {
  const router = useRouter();
  const [routes, setRoutes] = useState<RouteRow[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [routeId, setRouteId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  useEffect(() => {
    fetch("/api/tickets/routes").then((r) => r.json()).then((d) => setRoutes(d.routes || [])).catch(() => setError("Could not load routes"));
  }, []);
  useEffect(() => {
    const q = routeId ? "?routeId=" + routeId : "";
    fetch("/api/tickets/schedules" + q).then((r) => r.json()).then((d) => setSchedules(d.schedules || [])).catch(() => {});
  }, [routeId]);

  async function buy(scheduleId: string) {
    setError(""); setLoading(true);
    try {
      const res = await fetch("/api/tickets", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scheduleId }) });
      const data = await res.json();
      if (res.status === 401) { router.push("/login?next=" + encodeURIComponent("/tickets")); return; }
      if (!res.ok) throw new Error(data.error || "Could not reserve seat");
      setTicketId(data.ticket.id); setPayAmount(data.ticket.price);
    } catch (err) { setError(err instanceof Error ? err.message : "Failed"); }
    finally { setLoading(false); }
  }

  return (
    <>
      <PageBanner title="Transport tickets" subtitle="Bus, train and intercity seats" breadcrumbs={[{ label: "Services", href: "/services" }, { label: "Tickets" }]} />
      <div className="container-app py-10">
        <div className="mb-6">
          <label className="label">Filter by route</label>
          <select className="input max-w-md" value={routeId} onChange={(e) => setRouteId(e.target.value)}>
            <option value="">All upcoming schedules</option>
            {routes.map((r) => <option key={r.id} value={r.id}>{r.origin} → {r.destination} ({r.mode})</option>)}
          </select>
        </div>
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        {ticketId && (<div className="mb-8"><h2 className="mb-3 text-lg font-semibold">Pay to confirm seat</h2><BankTransferCheckout amountNgn={payAmount} description="Transport ticket" transportTicketId={ticketId} /><p className="mt-3 text-sm text-slate-500">View in <Link href="/dashboard/tickets" className="text-brand-600 underline">My tickets</Link></p></div>)}
        <div className="space-y-3">{schedules.map((s) => (<div key={s.id} className="card flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">{s.origin} → {s.destination}</p><p className="text-sm text-slate-600">{s.operator} · {s.mode} · {s.availableSeats} seats</p><p className="text-xs text-slate-400">{formatDate(s.departAt)}</p></div><div className="text-right"><p className="font-bold">{formatNaira(s.price)}</p><button type="button" className="btn-primary btn-sm mt-2" disabled={loading || s.availableSeats < 1} onClick={() => buy(s.id)}>Buy ticket</button></div></div>))}</div>
      </div>
    </>
  );
}
