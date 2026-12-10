import { generateRef } from "./utils";

/** Build receipt payload after payment approval. */
export function buildReceipt(opts: {
  reference: string;
  amountNgn: number;
  description?: string | null;
  customerName?: string;
}) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://hama-logistics-web-dev-ninja-12-s-projects.vercel.app";
  const verifyUrl = `${appUrl}/receipts/${opts.reference}`;
  return {
    reference: opts.reference,
    receiptNumber: generateRef("RCT"),
    amountNgn: opts.amountNgn,
    currency: "NGN",
    description: opts.description || "Hama Logistics payment",
    customerName: opts.customerName,
    issuedAt: new Date().toISOString(),
    company: "Hama Logistics · Hama Enterprise Ng (RC 8827959)",
    qrPayload: verifyUrl,
    verifyUrl,
  };
}
