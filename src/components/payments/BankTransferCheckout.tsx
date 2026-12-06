"use client";

import { useEffect, useState } from "react";
import { formatNaira } from "@/lib/utils";

type InitResult = {
  paymentId: string;
  reference: string;
  amountNgn: number;
  bank: { bankName: string; accountName: string; accountNumber: string };
  instructions: string;
};

type Props = {
  amountNgn: number;
  description: string;
  shipmentId?: string;
  saleOrderId?: string;
  rentalBookingId?: string;
  flightBookingId?: string;
  transportTicketId?: string;
  walletTopUp?: boolean;
  installmentId?: string;
  allowWallet?: boolean;
  onComplete?: (paymentId: string, method?: string) => void;
};

export default function BankTransferCheckout(props: Props) {
  const [step, setStep] = useState<"choose" | "details" | "proof" | "done">("choose");
  const [init, setInit] = useState<InitResult | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  useEffect(() => {
    if (!props.allowWallet || props.walletTopUp) return;
    fetch("/api/wallet")
      .then((r) => r.json())
      .then((d) => {
        if (d.wallet) setWalletBalance(d.wallet.balance);
      })
      .catch(() => {});
  }, [props.allowWallet, props.walletTopUp]);

  async function startBankTransfer() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/payments/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountNgn: props.amountNgn,
          description: props.description,
          shipmentId: props.shipmentId,
          saleOrderId: props.saleOrderId,
          rentalBookingId: props.rentalBookingId,
          flightBookingId: props.flightBookingId,
          transportTicketId: props.transportTicketId,
          walletTopUp: props.walletTopUp,
          installmentId: props.installmentId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start payment");
      setInit(data);
      setStep("details");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function payWithWallet() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/wallet/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountNgn: props.amountNgn,
          description: props.description,
          shipmentId: props.shipmentId,
          saleOrderId: props.saleOrderId,
          rentalBookingId: props.rentalBookingId,
          flightBookingId: props.flightBookingId,
          transportTicketId: props.transportTicketId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Wallet payment failed");
      setStep("done");
      setInit({
        paymentId: data.payment.id,
        reference: data.payment.reference,
        amountNgn: props.amountNgn,
        bank: { bankName: "", accountName: "", accountNumber: "" },
        instructions: "Paid from wallet",
      });
      props.onComplete?.(data.payment.id, "WALLET");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  async function uploadProof(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!init) return;
    setError("");
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    fd.set("paymentId", init.paymentId);
    try {
      const res = await fetch("/api/payments/proof", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setStep("done");
      props.onComplete?.(init.paymentId, "BANK_TRANSFER");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  }

  if (step === "choose") {
    const canWallet =
      props.allowWallet &&
      !props.walletTopUp &&
      walletBalance !== null &&
      walletBalance >= props.amountNgn;

    return (
      <div className="card space-y-4 p-5">
        <p className="text-sm text-slate-600">
          Amount due:{" "}
          <strong className="text-brand-900">{formatNaira(props.amountNgn)}</strong>
        </p>
        {walletBalance !== null && props.allowWallet && !props.walletTopUp && (
          <p className="text-xs text-slate-500">Wallet balance: {formatNaira(walletBalance)}</p>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-col gap-2">
          {canWallet && (
            <button type="button" className="btn-accent w-full" disabled={loading} onClick={payWithWallet}>
              {loading ? "Processing..." : "Pay with wallet"}
            </button>
          )}
          <button type="button" className="btn-primary w-full" disabled={loading} onClick={startBankTransfer}>
            {loading ? "Preparing..." : "Pay by bank transfer"}
          </button>
        </div>
      </div>
    );
  }

  if (step === "details" && init) {
    return (
      <div className="card space-y-4 p-5">
        <h3 className="font-semibold text-brand-900">Transfer details</h3>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-2"><dt className="text-slate-500">Bank</dt><dd className="font-medium">{init.bank.bankName}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-slate-500">Account name</dt><dd className="font-medium">{init.bank.accountName}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-slate-500">Account number</dt><dd className="font-mono font-semibold">{init.bank.accountNumber}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-slate-500">Amount</dt><dd className="font-semibold text-brand-700">{formatNaira(init.amountNgn)}</dd></div>
          <div className="flex justify-between gap-2"><dt className="text-slate-500">Reference</dt><dd className="font-mono text-xs font-semibold">{init.reference}</dd></div>
        </dl>
        <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{init.instructions}</p>
        <button type="button" className="btn-primary w-full" onClick={() => setStep("proof")}>I have paid — upload proof</button>
      </div>
    );
  }

  if (step === "proof" && init) {
    return (
      <form onSubmit={uploadProof} className="card space-y-4 p-5">
        <h3 className="font-semibold text-brand-900">Upload proof of payment</h3>
        <p className="text-xs text-slate-500">Screenshot or PDF of the transfer receipt. Max 5MB.</p>
        <input name="file" type="file" accept="image/*,application/pdf" required className="input" />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={loading}>{loading ? "Uploading..." : "Submit proof"}</button>
      </form>
    );
  }

  return (
    <div className="card space-y-2 p-5 text-center">
      <p className="font-semibold text-brand-900">{init?.instructions === "Paid from wallet" ? "Payment successful" : "Proof submitted"}</p>
      <p className="text-sm text-slate-600">
        {init?.instructions === "Paid from wallet" ? (
          <>Your wallet was debited. Receipt reference below.</>
        ) : (
          <>Status: <strong>Awaiting confirmation</strong>. We will notify you when an admin reviews your payment.</>
        )}
      </p>
      {init && <p className="font-mono text-xs text-slate-400">{init.reference}</p>}
    </div>
  );
}
