"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Ticket = { id: string; qrCode: string; status: string; price: number; schedule: { departAt: string; origin: string; destination: string; mode: string; operator: string }; latestPayment: { status: string } | null };

export default function DashboardTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [error, setError] = useState("");
  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  useEffect(() => { fetch("/api/tickets").then((r) => r.json()).then((d) => { if (d.error) setError(d.error); else setTickets(d.tickets || []); }).catch(() => setError("Failed")); }, []);
  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="section-title">My tickets</h1><Link href="/tickets" className="btn-primary btn-sm">Buy ticket</Link></div>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      {payId && <div className="mb-6"><BankTransferCheckout amountNgn={payAmount} description="Transport ticket" transportTicketId={payId} /></div>}
      <div className="space-y-3">{tickets.map((t) => (<div key={t.id} className="card p-4 flex flex-wrap justify-between gap-2"><div><p className="font-semibold">{t.schedule.origin} → {t.schedule.destination}</p><p className="text-sm">{t.schedule.operator} · {t.status}</p><p className="text-xs text-slate-400">{formatDate(t.schedule.departAt)} · {t.qrCode}</p></div><div className="text-right"><p className="font-bold">{formatNaira(t.price)}</p>{(!t.latestPayment || t.latestPayment.status !== "SUCCESS") && t.status === "VALID" && <button type="button" className="btn-primary btn-sm mt-2" onClick={() => { setPayId(t.id); setPayAmount(t.price); }}>Pay now</button>}</div></div>))}</div>
      {tickets.length === 0 && !error && <p className="card p-6 text-center text-sm text-slate-500">No tickets yet.</p>}
    </div>
  );
}
