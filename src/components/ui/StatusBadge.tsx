import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  AWAITING_PROOF: "bg-amber-50 text-amber-800 border-amber-200",
  SUCCESS: "bg-emerald-50 text-emerald-800 border-emerald-200",
  APPROVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REJECTED: "bg-red-50 text-red-800 border-red-200",
  EXPIRED: "bg-slate-100 text-slate-600 border-slate-200",
  FAILED: "bg-red-50 text-red-800 border-red-200",
  ORDER_PLACED: "bg-sky-50 text-sky-800 border-sky-200",
  PICKED_UP: "bg-sky-50 text-sky-800 border-sky-200",
  IN_TRANSIT: "bg-blue-50 text-blue-800 border-blue-200",
  OUT_FOR_DELIVERY: "bg-indigo-50 text-indigo-800 border-indigo-200",
  DELIVERED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  CANCELLED: "bg-slate-100 text-slate-600 border-slate-200",
  CONFIRMED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  AVAILABLE: "bg-emerald-50 text-emerald-800 border-emerald-200",
  RESERVED: "bg-amber-50 text-amber-800 border-amber-200",
  SOLD: "bg-slate-100 text-slate-600 border-slate-200",
  open: "bg-amber-50 text-amber-800 border-amber-200",
  in_progress: "bg-sky-50 text-sky-800 border-sky-200",
  resolved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  closed: "bg-slate-100 text-slate-600 border-slate-200",
};

export default function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const label = status.replace(/_/g, " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold capitalize",
        styles[status] || "bg-slate-50 text-slate-700 border-slate-200",
        className
      )}
    >
      {label}
    </span>
  );
}
