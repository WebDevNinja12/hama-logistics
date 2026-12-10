"use client";

import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

type Flight = {
  id: string;
  origin: string;
  destination: string;
  departDate: string;
  status: string;
  totalAmount: number;
  airline?: string | null;
  flightNumber?: string | null;
  user?: { firstName: string; lastName: string };
};

export default function AdminFlightsPage() {
  const [rows, setRows] = useState<Flight[]>([]);
  const [error, setError] = useState("");
  const [quoteAmount, setQuoteAmount] = useState<Record<string, number>>({});

  function load() {
    fetch("/api/admin/flights")
      .then((r) => r.json())
      .then((d) => {
        if (d.error) setError(d.error);
        else setRows(d.flights || []);
      });
  }
  useEffect(() => {
    load();
  }, []);

  async function act(id: string, action: string, extra: Record<string, unknown> = {}) {
    setError("");
    const res = await fetch("/api/admin/flights", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, ...extra }),
    });
    const data = await res.json();
    if (!res.ok) setError(data.error || "Failed");
    else load();
  }

  return (
    <div>
      <h1 className="section-title mb-2">Flights</h1>
      <p className="mb-6 text-sm text-slate-500">Quote amounts, confirm bookings, attach e-ticket links</p>
      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
      <div className="space-y-3">
        {rows.map((f) => (
          <div key={f.id} className="card space-y-3 p-4">
            <div>
              <p className="font-semibold text-brand-900">{f.origin} → {f.destination}</p>
              <p className="text-sm text-slate-600">
                {formatDate(f.departDate)} · {f.status.replace(/_/g, " ")} · {formatNaira(f.totalAmount)}
              </p>
              <p className="text-xs text-slate-400">
                {f.user ? `${f.user.firstName} ${f.user.lastName}` : "Customer"}
                {f.airline ? ` · ${f.airline} ${f.flightNumber || ""}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <input
                type="number"
                className="input max-w-[140px] py-1"
                placeholder="Quote ₦"
                value={quoteAmount[f.id] ?? ""}
                onChange={(e) => setQuoteAmount({ ...quoteAmount, [f.id]: Number(e.target.value) })}
              />
              <button type="button" className="btn-primary btn-sm" onClick={() => act(f.id, "quote", { totalAmount: quoteAmount[f.id] || f.totalAmount })}>
                Send quote
              </button>
              <button type="button" className="btn-outline btn-sm" onClick={() => act(f.id, "confirm")}>Confirm</button>
              <button
                type="button"
                className="btn-outline btn-sm"
                onClick={() => {
                  const url = window.prompt("E-ticket URL");
                  if (url) act(f.id, "eticket", { eticketUrl: url });
                }}
              >
                Attach e-ticket
              </button>
              <button type="button" className="btn-outline btn-sm" onClick={() => act(f.id, "cancel")}>Cancel</button>
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="card p-6 text-center text-sm text-slate-500">No flight requests yet.</p>}
      </div>
    </div>
  );
}
