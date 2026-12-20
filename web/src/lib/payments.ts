import { Horizon } from "@stellar/stellar-sdk";
import { xlmToStroops } from "@/lib/featured-pricing";
import { getSupabase } from "@/lib/firebase";
import { notifyPurchase } from "@/lib/notify";

export interface VerifiedStellarPayment {
  txHash: string;
  amountXlm: string;
  sourceAddress: string;
  destinationAddress: string;
  network: "mainnet" | "testnet";
}

export interface PaymentRecordInput {
  tx_hash: string;
  product: string;
  user_id: number;
  project_id: number;
  amount: string | number;
  duration_days?: number;
  source_address: string;
  destination_address: string;
  network: "mainnet" | "testnet";
  created_at?: string;
}

export interface VerifyStellarPaymentOptions {
  txHash: string;
  destination: string;
  minAmountXlm: number;
  memo?: string;
}

export function verifyStellarPayment(
  options: VerifyStellarPaymentOptions,
): Promise<VerifiedStellarPayment>;
export function verifyStellarPayment(
  txHash: string,
  expectedAmountXlm?: number,
  expectedMemo?: string,
  expectedDestination?: string,
): Promise<VerifiedStellarPayment>;
export async function verifyStellarPayment(
  input: string | VerifyStellarPaymentOptions,
  expectedAmountXlm?: number,
  expectedMemoOrDestination?: string,
  expectedDestination?: string,
): Promise<VerifiedStellarPayment> {
  const isOptions = typeof input !== "string";
  const txHash = isOptions ? input.txHash : input;
  if (!/^[a-f0-9]{64}$/i.test(txHash)) {
    throw new Error("Invalid Stellar transaction hash");
  }
  const normalizedHash = txHash.toLowerCase();

  const destinationAddress = isOptions
    ? input.destination
    : expectedDestination ||
      (expectedAmountXlm === undefined ? expectedMemoOrDestination : undefined) ||
      process.env.STELLAR_PAYMENT_ADDRESS;
  if (!destinationAddress) {
    throw new Error(
      isOptions
        ? "Stellar payment destination is required"
        : "STELLAR_PAYMENT_ADDRESS is not configured",
    );
  }
  const expectedMemo = isOptions
    ? input.memo
    : expectedAmountXlm === undefined
      ? undefined
      : expectedMemoOrDestination;
  const minimumAmountXlm = isOptions ? input.minAmountXlm : expectedAmountXlm;
  if (
    minimumAmountXlm !== undefined &&
    (!Number.isFinite(minimumAmountXlm) || minimumAmountXlm <= 0)
  ) {
    throw new Error("Expected XLM amount must be a positive number");
  }

  const network =
    process.env.NEXT_PUBLIC_CONTRACT_NETWORK === "mainnet" ? "mainnet" : "testnet";
  const server = new Horizon.Server(
    process.env.STELLAR_HORIZON_URL ||
      (network === "mainnet"
        ? "https://horizon.stellar.org"
        : "https://horizon-testnet.stellar.org"),
  );

  const transaction = await server.transactions().transaction(normalizedHash).call();
  if (!transaction.successful) {
    throw new Error("Stellar transaction was not successful");
  }
  if (
    expectedMemo !== undefined &&
    (transaction.memo !== expectedMemo || transaction.memo_type !== "text")
  ) {
    throw new Error("Stellar transaction does not contain the required text memo");
  }

  const operations = await server
    .operations()
    .forTransaction(normalizedHash)
    .limit(200)
    .call();
  const expectedStroops = minimumAmountXlm === undefined
    ? null
    : xlmToStroops(minimumAmountXlm);
  const payment = operations.records.find(
    (operation) =>
      operation.type === "payment" &&
      operation.transaction_successful &&
      operation.asset_type === "native" &&
      operation.to === destinationAddress &&
      xlmToStroops(operation.amount) > BigInt(0) &&
      (expectedStroops === null ||
        (isOptions
          ? xlmToStroops(operation.amount) >= expectedStroops
          : xlmToStroops(operation.amount) === expectedStroops)),
  );

  if (!payment || payment.type !== "payment") {
    throw new Error("Stellar transaction does not contain the required XLM payment");
  }

  return {
    txHash: normalizedHash,
    amountXlm: payment.amount,
    sourceAddress: payment.from,
    destinationAddress,
    network,
  };
}

export async function recordPayment(
  payment: PaymentRecordInput,
  options?: { projectName?: string | null },
): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from("payments").insert({
    tx_hash: payment.tx_hash,
    product: payment.product,
    user_id: payment.user_id,
    project_id: payment.project_id,
    amount: payment.amount,
    duration_days: payment.duration_days,
    source_address: payment.source_address,
    destination_address: payment.destination_address,
    network: payment.network,
    created_at: payment.created_at ?? new Date().toISOString(),
  });

  if (error) {
    throw error;
  }

  void notifyPurchase({
    product: payment.product,
    amount: payment.amount,
    project_id: payment.project_id,
    project_name: options?.projectName,
    network: payment.network,
    tx_hash: payment.tx_hash,
  }).catch((err) => {
    console.error("Unhandled purchase notification error:", err);
  });
}
