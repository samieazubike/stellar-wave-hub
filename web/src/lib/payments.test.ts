import { beforeEach, describe, expect, it, vi } from "vitest";

const { lookupTransaction, lookupOperations } = vi.hoisted(() => ({
  lookupTransaction: vi.fn(),
  lookupOperations: vi.fn(),
}));
vi.mock("@stellar/stellar-sdk", () => ({
  Horizon: {
    Server: class {
      transactions() { return { transaction: (hash: string) => ({ call: () => lookupTransaction(hash) }) }; }
      operations() { return { forTransaction: (hash: string) => ({ limit: () => ({ call: () => lookupOperations(hash) }) }) }; }
    },
  },
}));

import { verifyStellarPayment } from "./payments";

const hash = "a".repeat(64);
beforeEach(() => {
  vi.clearAllMocks();
  process.env.NEXT_PUBLIC_CONTRACT_NETWORK = "testnet";
  lookupTransaction.mockResolvedValue({ successful: true });
  lookupOperations.mockResolvedValue({ records: [{
    type: "payment",
    transaction_successful: true,
    asset_type: "native",
    to: "GDONATIONS",
    from: "GSENDER",
    amount: "12.3456789",
  }] });
});

describe("verifyStellarPayment for donations", () => {
  it("uses Horizon's amount and canonicalizes the hash before redemption", async () => {
    const payment = await verifyStellarPayment(hash.toUpperCase(), undefined, undefined, "GDONATIONS");
    expect(payment).toMatchObject({ txHash: hash, amountXlm: "12.3456789", destinationAddress: "GDONATIONS" });
    expect(lookupTransaction).toHaveBeenCalledWith(hash);
    expect(lookupOperations).toHaveBeenCalledWith(hash);
  });

  it("rejects payments to a different address or with zero amount", async () => {
    await expect(verifyStellarPayment(hash, undefined, undefined, "GOTHER")).rejects.toThrow();
    lookupOperations.mockResolvedValue({ records: [{
      type: "payment", transaction_successful: true, asset_type: "native",
      to: "GDONATIONS", from: "GSENDER", amount: "0",
    }] });
    await expect(verifyStellarPayment(hash, undefined, undefined, "GDONATIONS")).rejects.toThrow();
  });

  it("verifies the exact memo, destination, and minimum amount for reviewer tips", async () => {
    lookupTransaction.mockResolvedValue({
      successful: true,
      memo: "rtip:42",
      memo_type: "text",
    });

    await expect(
      verifyStellarPayment({
        txHash: hash,
        destination: "GDONATIONS",
        minAmountXlm: 1,
        memo: "rtip:42",
      }),
    ).resolves.toMatchObject({
      txHash: hash,
      destinationAddress: "GDONATIONS",
      amountXlm: "12.3456789",
    });
  });

  it("rejects reviewer-tip payments with a different memo or insufficient amount", async () => {
    lookupTransaction.mockResolvedValue({
      successful: true,
      memo: "rtip:43",
      memo_type: "text",
    });
    await expect(
      verifyStellarPayment({
        txHash: hash,
        destination: "GDONATIONS",
        minAmountXlm: 1,
        memo: "rtip:42",
      }),
    ).rejects.toThrow("required text memo");

    lookupTransaction.mockResolvedValue({
      successful: true,
      memo: "rtip:42",
      memo_type: "text",
    });
    await expect(
      verifyStellarPayment({
        txHash: hash,
        destination: "GDONATIONS",
        minAmountXlm: 20,
        memo: "rtip:42",
      }),
    ).rejects.toThrow("required XLM payment");
  });
});
