"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Schedule = {
  id: string; origin: string; destination: string; mode: string; operator: string;
  departAt: string; availableSeats: number; price: number;
};
type Ticket = {
  id: string; qrCode: string; status: string; price: number; seatNumber: string | null;
  schedule: { departAt: string; origin: string; destination: string; mode: string; operator: string };
};

export default function TicketsDashboardPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [error, setError] = useState("");
  const [showBrowse, setShowBrowse] = useState(false);
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  async function load() {
    const res = await fetch("/api/tickets");
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Could not load tickets"); return; }
    setTickets(data.tickets || []);
  }
  async function loadSchedules() {
    const res = await fetch("/api/tickets/schedules");
    const data = await res.json();
    if (res.ok) setSchedules(data.schedules || []);
  }
  useEffect(() => { load(); }, []);

  async function buy(scheduleId: string, price: number) {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not reserve seat");
      setPayId(data.ticket.id);
      setPayAmount(data.ticket.price || price);
      setShowBrowse(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally { setLoading(false); }
  }

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Tickets</h1>
          <p className="text-sm text-slate-500">Bus, train and intercity seats</p>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-primary btn-sm" onClick={() => { setShowBrowse((v) => !v); if (!schedules.length) loadSchedules(); }}>
            {showBrowse ? "Hide schedules" : "Buy ticket"}
          </button>
          <Link href="/dashboard" className="btn-ghost btn-sm">Dashboard</Link>
        </div>
      </div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {showBrowse && (
        <div className="mb-6 space-y-2">
          {schedules.map((s) => (
            <div key={s.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold text-brand-900">{s.origin} → {s.destination}</p>
                <p className="text-sm text-slate-600">{s.mode} · {s.operator} · {formatDate(s.departAt)}</p>
                <p className="text-xs text-slate-500">{s.availableSeats} seats · {formatNaira(s.price)}</p>
              </div>
              <button type="button" className="btn-primary btn-sm" disabled={loading || s.availableSeats < 1} onClick={() => buy(s.id, s.price)}>Reserve</button>
            </div>
          ))}
          {schedules.length === 0 && <p className="card p-4 text-sm text-slate-500">No upcoming schedules</p>}
        </div>
      )}
      {payId && (
        <div className="mb-6 max-w-lg">
          <BankTransferCheckout amountNgn={payAmount} description="Transport ticket" transportTicketId={payId} allowWallet onComplete={() => { setPayId(null); load(); }} />
        </div>
      )}
      <div className="space-y-3">
        {tickets.map((t) => (
          <div key={t.id} className="card p-4">
            <p className="font-semibold text-brand-900">{t.schedule.origin} → {t.schedule.destination}</p>
            <p className="text-sm text-slate-600">{t.schedule.mode} · {formatDate(t.schedule.departAt)}</p>
            <p className="text-xs font-mono text-brand-700">{t.qrCode}</p>
            <p className="text-xs text-slate-500">{t.status} · {formatNaira(t.price)}</p>
            {t.status === "VALID" && (
              <button type="button" className="btn-outline btn-sm mt-2" onClick={() => { setPayId(t.id); setPayAmount(t.price); }}>Pay / proof</button>
            )}
          </div>
        ))}
        {tickets.length === 0 && !error && <p className="card p-8 text-center text-slate-500">No tickets yet</p>}
      </div>
    </div>
  );
}
