import prisma from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

/** Orders workspace = recent shipments (logistics order pipeline). */
export default async function AdminOrdersPage() {
  let rows: {
    id: string;
    trackingCode: string | null;
    status: string;
    createdAt: Date;
    customerName: string | null;
    customerEmail: string | null;
  }[] = [];

  try {
    const shipments = await prisma.shipment.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        trackingCode: true,
        status: true,
        createdAt: true,
        customerName: true,
        customerEmail: true,
      },
    });
    rows = shipments;
  } catch {
    try {
      // Fallback if field names differ
      const shipments = await prisma.shipment.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
      });
      rows = shipments.map((s: Record<string, unknown>) => ({
        id: String(s.id),
        trackingCode: (s.trackingCode as string) || (s.tracking as string) || null,
        status: String(s.status || "UNKNOWN"),
        createdAt: (s.createdAt as Date) || new Date(),
        customerName: (s.customerName as string) || null,
        customerEmail: (s.customerEmail as string) || null,
      }));
    } catch {
      rows = [];
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="section-title mb-1">Orders</h1>
          <p className="text-sm text-slate-500">
            Recent shipments as the order pipeline. Open Shipments for full detail.
          </p>
        </div>
        <Link href="/admin/shipments" className="text-sm font-medium text-secondary hover:underline">
          All shipments →
        </Link>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-surface-muted text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Reference</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                  No orders yet. New shipments will appear here.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-surface-muted/50">
                <td className="px-3 py-2 font-mono text-xs">
                  {r.trackingCode || r.id.slice(0, 10)}
                </td>
                <td className="px-3 py-2">
                  <div className="text-slate-800">{r.customerName || "—"}</div>
                  <div className="text-xs text-slate-500">{r.customerEmail || ""}</div>
                </td>
                <td className="px-3 py-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {r.status}
                  </span>
                </td>
                <td className="px-3 py-2 text-xs text-slate-500">
                  {new Date(r.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
