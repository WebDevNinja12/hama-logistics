"use client";
import { useEffect, useState } from "react";
import { formatNaira, formatDate } from "@/lib/utils";

export default function AdminTicketsPage() {
  const [routes, setRoutes] = useState<Array<{ id: string; origin: string; destination: string; mode: string; schedules: Array<{ id: string; departAt: string; availableSeats: number; price: number; operator: string }> }>>([]);
  const [qrCode, setQrCode] = useState("");
  const [scanResult, setScanResult] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/admin/routes").then((r) => r.json()).then((d) => { if (d.error) setError(d.error); else setRoutes(d.routes || []); }).catch(() => setError("Failed")); }, []);
  async function validate(action: "check" | "use") {
    setError(""); setScanResult("");
    const res = await fetch("/api/admin/tickets/validate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ qrCode, action }) });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed"); return; }
    setScanResult(JSON.stringify(data, null, 2));
  }
  return (
    <div>
      <h1 className="section-title mb-6">Tickets and routes</h1>
      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}
      <div className="card mb-8 p-4">
        <h2 className="mb-3 font-semibold">Validate ticket QR</h2>
        <div className="flex flex-wrap gap-2"><input className="input max-w-sm" value={qrCode} onChange={(e) => setQrCode(e.target.value)} placeholder="QR code" /><button type="button" className="btn-outline btn-sm" onClick={() => validate("check")}>Check</button><button type="button" className="btn-primary btn-sm" onClick={() => validate("use")}>Mark used</button></div>
        {scanResult && <pre className="mt-3 overflow-auto rounded bg-slate-50 p-3 text-xs">{scanResult}</pre>}
      </div>
      <div className="space-y-4">{routes.map((r) => (<div key={r.id} className="card p-4"><p className="font-semibold">{r.origin} → {r.destination} ({r.mode})</p><ul className="mt-2 space-y-1 text-sm text-slate-600">{r.schedules?.map((s) => <li key={s.id}>{s.operator} · {formatDate(s.departAt)} · {s.availableSeats} seats · {formatNaira(s.price)}</li>)}</ul></div>))}</div>
    </div>
  );
}
