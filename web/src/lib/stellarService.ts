import { Horizon, rpc, xdr } from "@stellar/stellar-sdk";

const HORIZON_URL =
  process.env.STELLAR_HORIZON_URL || "https://horizon.stellar.org";
const server = new Horizon.Server(HORIZON_URL);

const NETWORK_URLS = {
  mainnet: {
    horizon: "https://horizon.stellar.org",
    rpc: "https://soroban-rpc.mainnet.stellar.gateway.fm",
  },
  testnet: {
    horizon: "https://horizon-testnet.stellar.org",
    rpc: "https://soroban-testnet.stellar.org",
  },
} as const;

export async function validateStellarIdentifiers(
  accountId: string,
  contractId: string,
  network: "testnet" | "mainnet",
) {
  const endpoints = NETWORK_URLS[network];
  const accountServer = new Horizon.Server(endpoints.horizon);
  const contractServer = new rpc.Server(endpoints.rpc);

  if (accountId) {
    try {
      await accountServer.loadAccount(accountId);
    } catch (error: unknown) {
      if (error && typeof error === "object" && "response" in error &&
          (error.response as { status?: number })?.status === 404) {
        return { accountExists: false, contractExists: true };
      }
      throw error;
    }
  }

  if (contractId) {
    try {
      await contractServer.getContractData(
        contractId,
        xdr.ScVal.scvLedgerKeyContractInstance(),
        rpc.Durability.Persistent,
      );
    } catch (error: unknown) {
      if (error && typeof error === "object" && "code" in error &&
          (error as { code?: number }).code === -32602) {
        return { accountExists: true, contractExists: false };
      }
      throw error;
    }
  }

  return { accountExists: true, contractExists: true };
}

interface PaymentRecord {
  id: string;
  type: string;
  created_at: string;
  amount?: string;
  asset_type?: string;
  asset_code?: string;
  from?: string;
  to?: string;
  transaction_hash?: string;
}

interface ContractInvocationRecord {
  id: string;
  type: string;
  created_at: string;
  function?: string;
  transaction_hash?: string;
}

export async function getAccountSummary(accountId: string) {
  const account = await server.loadAccount(accountId);
  return {
    id: account.id,
    balances: account.balances.map((b) => ({
      asset_type: b.asset_type,
      asset_code: "asset_code" in b ? b.asset_code : "XLM",
      asset_issuer: "asset_issuer" in b ? b.asset_issuer : undefined,
      balance: b.balance,
    })),
    sequence: account.sequence,
  };
}

export async function getRecentTransactions(accountId: string, limit = 20) {
  const payments = await server
    .payments()
    .forAccount(accountId)
    .limit(limit)
    .order("desc")
    .call();

  const records = payments.records as unknown as PaymentRecord[];
  return records.map((r) => ({
    id: r.id,
    type: r.type,
    created_at: r.created_at,
    amount: r.amount,
    asset_type: r.asset_type,
    asset_code: r.asset_code,
    from: r.from,
    to: r.to,
    transaction_hash: r.transaction_hash,
  }));
}

export async function getContractInvocations(accountId: string, limit = 20) {
  const ops = await server
    .operations()
    .forAccount(accountId)
    .limit(limit)
    .order("desc")
    .call();

  const records = ops.records as unknown as ContractInvocationRecord[];
  return records
    .filter((r) => r.type === "invoke_host_function")
    .map((r) => ({
      id: r.id,
      type: r.type,
      created_at: r.created_at,
      function: r.function,
      transaction_hash: r.transaction_hash,
    }));
}
