/** Vehicle sales helpers – deposit, installments, high-value detection */

export const HIGH_VALUE_CATEGORIES = new Set(["JET", "HELICOPTER"]);

export function isHighValueCategory(category: string): boolean {
  return HIGH_VALUE_CATEGORIES.has(category);
}

export function suggestedDeposit(priceNgn: number, explicitDeposit?: number | null): number {
  if (explicitDeposit != null && explicitDeposit > 0) return Math.round(Number(explicitDeposit));
  return Math.round(priceNgn * 0.2);
}

export type InstallmentPlan = {
  months: number;
  depositNgn: number;
  monthlyNgn: number;
  schedule: { dueDate: string; amount: number; index: number }[];
};

/** Simple equal monthly installments after deposit. */
export function buildInstallmentPlan(
  totalNgn: number,
  depositNgn: number,
  months: number,
  startDate = new Date()
): InstallmentPlan {
  const m = Math.max(1, Math.min(months, 36));
  const principal = Math.max(0, totalNgn - depositNgn);
  const monthly = Math.ceil(principal / m / 50) * 50;
  const schedule: InstallmentPlan["schedule"] = [];
  for (let i = 1; i <= m; i++) {
    const due = new Date(startDate);
    due.setMonth(due.getMonth() + i);
    const isLast = i === m;
    const amount = isLast ? Math.max(0, principal - monthly * (m - 1)) : monthly;
    schedule.push({
      index: i,
      dueDate: due.toISOString(),
      amount,
    });
  }
  return { months: m, depositNgn, monthlyNgn: monthly, schedule };
}
