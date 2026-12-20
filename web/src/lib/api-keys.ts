import { apiKeysCol } from "@/lib/db";
import { getSupabase } from "@/lib/firebase";
import { checkRateLimit } from "@/lib/rate-limit";

export const FREE_TIER_LIMIT = 1000; // requests per day
export const PRO_TIER_LIMIT = 50000; // requests per day
export const PRO_TIER_DURATION_DAYS = 30;

export interface ApiKey {
  id: string;
  user_id: number;
  name: string | null;
  tier: "free" | "pro";
  tier_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export function getApiKeyLimit(tier: string, tierExpiresAt: string | null): number {
  if (tier === "pro" && tierExpiresAt && new Date(tierExpiresAt) > new Date()) {
    return PRO_TIER_LIMIT;
  }
  return FREE_TIER_LIMIT;
}

export function isProTierActive(tier: string, tierExpiresAt: string | null): boolean {
  if (tier !== "pro") return false;
  if (!tierExpiresAt) return false;
  return new Date(tierExpiresAt) > new Date();
}

export async function getApiKey(id: string): Promise<ApiKey | null> {
  const doc = await apiKeysCol.ref.doc(id).get();
  if (!doc.exists) return null;
  return doc.data() as ApiKey;
}

export async function getApiKeysByUser(userId: number): Promise<ApiKey[]> {
  const snap = await apiKeysCol.ref.where("user_id", "==", userId).get();
  return snap.docs.map((d) => d.data() as ApiKey);
}

export async function createApiKey(userId: number, name?: string): Promise<ApiKey> {
  const id = `ak_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const now = new Date().toISOString();
  const key: ApiKey = {
    id,
    user_id: userId,
    name: name || null,
    tier: "free",
    tier_expires_at: null,
    created_at: now,
    updated_at: now,
  };
  await apiKeysCol.ref.doc(id).set(key as unknown as Record<string, unknown>);
  return key;
}

export async function upgradeApiKeyToPro(id: string): Promise<ApiKey> {
  const key = await getApiKey(id);
  if (!key) throw new Error("API key not found");

  const expiresAt = new Date(
    Date.now() + PRO_TIER_DURATION_DAYS * 24 * 60 * 60 * 1000,
  ).toISOString();

  const supabase = getSupabase();
  const { error } = await supabase
    .from("api_keys")
    .update({ tier: "pro", tier_expires_at: expiresAt, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;

  const updated = await getApiKey(id);
  if (!updated) throw new Error("Failed to retrieve updated API key");
  return updated;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  retryAfterSeconds?: number;
}

export function checkApiKeyRateLimit(
  keyId: string,
  tier: string,
  tierExpiresAt: string | null,
): RateLimitCheckResult {
  const limit = getApiKeyLimit(tier, tierExpiresAt);
  const windowMs = 24 * 60 * 60 * 1000; // 24 hours
  const result = checkRateLimit(`api:${keyId}`, { limit, windowMs });

  if (result.allowed) {
    return {
      allowed: true,
      remaining: result.remaining,
      limit,
    };
  }

  return {
    allowed: false,
    remaining: 0,
    limit,
    retryAfterSeconds: result.retryAfterSeconds,
  };
}

export async function recordPayment(params: {
  txHash: string;
  product: string;
  userId: number;
  apiKeyId: string;
  amount: number;
  sourceAddress: string;
  destinationAddress: string;
  network: string;
}): Promise<void> {
  const supabase = getSupabase();
  const { error } = await supabase.from("payments").insert({
    tx_hash: params.txHash,
    product: params.product,
    user_id: params.userId,
    api_key_id: params.apiKeyId,
    amount: params.amount,
    source_address: params.sourceAddress,
    destination_address: params.destinationAddress,
    network: params.network,
  });

  if (error) {
    // Check for unique constraint violation (tx_hash already used)
    if (error.code === "23505") {
      throw new Error("This transaction has already been redeemed");
    }
    throw error;
  }
}

export function rateLimitHeaders(
  remaining: number,
  limit: number,
): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(limit),
    "X-RateLimit-Remaining": String(remaining),
  };
}

export async function isPaymentRedeemed(txHash: string): Promise<boolean> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("payments")
    .select("id")
    .eq("tx_hash", txHash)
    .maybeSingle();

  if (error) throw error;
  return data !== null;
}