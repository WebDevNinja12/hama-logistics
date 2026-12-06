/** Vehicle sales helpers – deposit, installments, high-value detection */

export function isHighValueAsset(category: string, priceNgn: number): boolean {
  const cat = category.toLowerCase();
  if (cat.includes("jet") || cat.includes("aircraft") || cat.includes("helicopter")) return true;
  return priceNgn >= 50_000_000;
}

export function defaultDepositNgn(priceNgn: number): number {
  return Math.round(priceNgn * 0.2);
}

export function buildInstallmentSchedule(opts: {
  totalNgn: number;
  depositNgn: number;
  months: number;
  startDate?: Date;
}) {
  const remaining = Math.max(0, opts.totalNgn - opts.depositNgn);
  const months = Math.max(1, opts.months);
  const per = Math.ceil(remaining / months);
  const start = opts.startDate || new Date();
  return Array.from({ length: months }, (_, i) => {
    const due = new Date(start);
    due.setMonth(due.getMonth() + i + 1);
    const amount = i === months - 1 ? remaining - per * (months - 1) : per;
    return { installmentNo: i + 1, dueAt: due.toISOString(), amountNgn: amount };
  });
}
