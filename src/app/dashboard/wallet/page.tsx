"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatNaira, formatDate } from "@/lib/utils";
import BankTransferCheckout from "@/components/payments/BankTransferCheckout";

type Tx = {
  id: string;
  type: string;
  amount: number;
  description: string | null;
  reference: string | null;
  createdAt: string;
};

export default function WalletPage() {
  const [balance, setBalance] = useState(0);
  const [txs, setTxs] = useState<Tx[]>([]);
  const [error, setError] = useState("");
  const [topUpAmount, setTopUpAmount] = useState(5000);
  const [showTopUp, setShowTopUp] = useState(false);

  async function load() {
    const res = await fetch("/api/wallet");
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not load wallet");
      return;
    }
    setBalance(data.wallet.balance);
    setTxs(data.wallet.transactions || []);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="container-app py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="section-title">Wallet</h1>
          <p className="text-sm text-slate-500">Top up by bank transfer · spend on rides & bookings</p>
        </div>
        <Link href="/dashboard" className="btn-ghost btn-sm">
          ← Dashboard
        </Link>
      </div>

      {error && <p className="mb-4 text-sm text-red-600">{error}</p>}

      <div className="card mb-6 p-6">
        <p className="text-xs font-medium uppercase text-slate-500">Available balance</p>
        <p className="mt-1 text-3xl font-bold text-brand-800">{formatNaira(balance)}</p>
        <button type="button" className="btn-primary mt-4" onClick={() => setShowTopUp((v) => !v)}>
          {showTopUp ? "Hide top-up" : "Top up wallet"}
        </button>
      </div>

      {showTopUp && (
        <div className="mb-8 space-y-3">
          <div className="card p-4">
            <label className="label">Amount (₦)</label>
            <input
              type="number"
              min={100}
              step={100}
              className="input"
              value={topUpAmount}
              onChange={(e) => setTopUpAmount(Number(e.target.value) || 0)}
            />
          </div>
          {topUpAmount >= 100 && (
            <BankTransferCheckout
              amountNgn={topUpAmount}
              description={`Wallet top-up ₦${topUpAmount.toLocaleString("en-NG")}`}
              walletTopUp
              onComplete={() => {
                setShowTopUp(false);
                load();
              }}
            />
          )}
        </div>
      )}

      <h2 className="mb-3 font-semibold text-brand-900">Recent transactions</h2>
      <div className="card overflow-hidden">
        {txs.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">No transactions yet</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {txs.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <div>
                  <p className="font-medium text-slate-800">
                    {t.description || (t.type === "credit" ? "Credit" : "Debit")}
                  </p>
                  <p className="text-xs text-slate-400">
                    {formatDate(t.createdAt)}
                    {t.reference ? ` · ${t.reference}` : ""}
                  </p>
                </div>
                <p className={`font-semibold ${t.type === "credit" ? "text-emerald-600" : "text-slate-800"}`}>
                  {t.type === "credit" ? "+" : "−"}
                  {formatNaira(t.amount)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
