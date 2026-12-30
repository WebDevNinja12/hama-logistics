/**
 * Payment layer – bank transfer only for now.
 * PaymentProvider interface allows adding Paystack (or others) later without rewriting call sites.
 */
import { generateRef } from "./utils";
import prisma from "./prisma";

export type PaymentInitInput = {
  userId: string;
  amountNgn: number;
  description: string;
  saleOrderId?: string;
  rentalBookingId?: string;
  flightBookingId?: string;
  transportTicketId?: string;
  shipmentId?: string;
  walletTopUp?: boolean;
  installmentId?: string;
  idempotencyKey?: string;
};

export type PaymentInitResult = {
  paymentId: string;
  reference: string;
  amountNgn: number;
  method: "BANK_TRANSFER";
  bank: BankAccountDetails;
  instructions: string;
  status: "AWAITING_PROOF";
};

export type BankAccountDetails = {
  bankName: string;
  accountName: string;
  accountNumber: string;
};

export interface PaymentProvider {
  readonly name: string;
  initialize(input: PaymentInitInput): Promise<PaymentInitResult>;
  verify?(reference: string): Promise<{ success: boolean; amountNgn?: number }>;
}

export async function getBankAccountDetails(): Promise<BankAccountDetails> {
  try {
    const row = await prisma.setting.findUnique({ where: { key: "bank_account" } });
    if (row?.value && typeof row.value === "object") {
      const v = row.value as Record<string, string>;
      if (v.bankName && v.accountName && v.accountNumber) {
        return {
          bankName: v.bankName,
          accountName: v.accountName,
          accountNumber: v.accountNumber,
        };
      }
    }
  } catch {
    // DB may be unavailable during build
  }
  return {
    bankName: process.env.BANK_NAME || "Example Bank",
    accountName: process.env.BANK_ACCOUNT_NAME || "Hama Enterprise Ng",
    accountNumber: process.env.BANK_ACCOUNT_NUMBER || "0123456789",
  };
}

export function unpaidExpiryHours(): number {
  const n = Number(process.env.UNPAID_ORDER_EXPIRY_HOURS);
  return Number.isFinite(n) && n > 0 ? n : 24;
}

export class BankTransferProvider implements PaymentProvider {
  readonly name = "BANK_TRANSFER";

  async initialize(input: PaymentInitInput): Promise<PaymentInitResult> {
    const reference = generateRef("BT");
    const bank = await getBankAccountDetails();

    const payment = await prisma.payment.create({
      data: {
        userId: input.userId,
        amount: input.amountNgn,
        currency: "NGN",
        method: "BANK_TRANSFER",
        status: "AWAITING_PROOF",
        reference,
        description: input.description,
        saleOrderId: input.saleOrderId,
        rentalBookingId: input.rentalBookingId,
        flightBookingId: input.flightBookingId,
        transportTicketId: input.transportTicketId,
        shipmentId: input.shipmentId,
        meta: {
          ...(input.walletTopUp ? { walletTopUp: true } : {}),
          ...(input.installmentId ? { installmentId: input.installmentId } : {}),
          ...(input.idempotencyKey ? { idempotencyKey: input.idempotencyKey } : {}),
        },
      },
    });

    return {
      paymentId: payment.id,
      reference,
      amountNgn: input.amountNgn,
      method: "BANK_TRANSFER",
      bank,
      status: "AWAITING_PROOF",
      instructions: `Transfer exactly ₦${input.amountNgn.toLocaleString("en-NG")} to the account below. Use reference ${reference} as the narration, then upload your payment proof.`,
    };
  }
}

let activeProvider: PaymentProvider = new BankTransferProvider();

export function getPaymentProvider(): PaymentProvider {
  return activeProvider;
}

export function setPaymentProvider(provider: PaymentProvider) {
  activeProvider = provider;
}

export function bankTransferDetails() {
  return {
    bankName: process.env.BANK_NAME || "Example Bank",
    accountName: process.env.BANK_ACCOUNT_NAME || "Hama Enterprise Ng",
    accountNumber: process.env.BANK_ACCOUNT_NUMBER || "0123456789",
  };
}
