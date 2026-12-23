import { createHash } from "node:crypto";
import { getSupabase } from "./firebase";

export type VerifiedApiKey = {
  id: string;
  userId: number;
  tier: string;
};

function getApiKeyFromRequest(request: Request): string | null {
  const headerKey = request.headers.get("x-api-key")?.trim();
  if (headerKey) return headerKey;

  const authorization = request.headers.get("authorization")?.trim();
  if (!authorization) return null;

  if (authorization.startsWith("ApiKey ")) {
    return authorization.slice("ApiKey ".length).trim() || null;
  }
  if (authorization.startsWith("Bearer ")) {
    return authorization.slice("Bearer ".length).trim() || null;
  }

  return null;
}

/** Validate an API key without ever storing or returning its plaintext value. */
export async function verifyApiKey(request: Request): Promise<VerifiedApiKey | null> {
  const apiKey = getApiKeyFromRequest(request);
  if (!apiKey || !/^swh_live_[A-Za-z0-9_-]{43}$/.test(apiKey)) return null;

  const keyHash = createHash("sha256").update(apiKey).digest("hex");

  try {
    const supabase = getSupabase();
    const { data: key, error } = await supabase
      .from("api_keys")
      .select("id, user_id, tier")
      .eq("key_hash", keyHash)
      .is("revoked_at", null)
      .maybeSingle();

    if (error || !key) return null;

    // The active-key predicate makes verification fail if a concurrent request revoked it.
    const { data: updated, error: updateError } = await supabase
      .from("api_keys")
      .update({ last_used_at: new Date().toISOString() })
      .eq("id", key.id)
      .is("revoked_at", null)
      .select("id")
      .maybeSingle();

    if (updateError || !updated) return null;

    return {
      id: String(key.id),
      userId: Number(key.user_id),
      tier: String(key.tier),
    };
  } catch {
    return null;
  }
}

// --- #490 API Key Tier Management ---

export interface ApiKey {
  id: string;
  user_id: number;
  name: string | null;
  tier: "free" | "pro";
  tier_expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export const FREE_TIER_LIMIT = 1000;
export const PRO_TIER_LIMIT = 50000;
export const PRO_TIER_DURATION_DAYS = 30;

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
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("api_keys")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  return {
    id: String(data.id),
    user_id: Number(data.user_id),
    name: data.name ? String(data.name) : null,
    tier: (data.tier === "pro" ? "pro" : "free") as "free" | "pro",
    tier_expires_at: data.tier_expires_at ? String(data.tier_expires_at) : null,
    created_at: String(data.created_at),
    updated_at: String(data.updated_at ?? data.created_at),
  };
}

export async function getApiKeysByUser(userId: number): Promise<ApiKey[]> {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("api_keys")
    .select("*")
    .eq("user_id", userId);

  if (error || !data) return [];

  return data.map((row: Record<string, unknown>) => ({
    id: String(row.id),
    user_id: Number(row.user_id),
    name: row.name ? String(row.name) : null,
    tier: (row.tier === "pro" ? "pro" : "free") as "free" | "pro",
    tier_expires_at: row.tier_expires_at ? String(row.tier_expires_at) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at ?? row.created_at),
  }));
}

export async function createApiKey(userId: number, name?: string): Promise<ApiKey> {
  const supabase = getSupabase();
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from("api_keys")
    .insert({
      user_id: userId,
      name: name || null,
      tier: "free",
      tier_expires_at: null,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();

  if (error) throw error;

  return {
    id: String(data.id),
    user_id: Number(data.user_id),
    name: data.name ? String(data.name) : null,
    tier: "free",
    tier_expires_at: null,
    created_at: String(data.created_at),
    updated_at: String(data.updated_at ?? data.created_at),
  };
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
    if (error.code === "23505") {
      throw new Error("This transaction has already been redeemed");
    }
    throw error;
  }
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

// --- Rate Limit ---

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
  const windowMs = 24 * 60 * 60 * 1000;
  // In-memory rate limit check
  const key = `api:${keyId}`;
  const now = Date.now();
  // Simple in-memory counter
  if (!(globalThis as Record<string, unknown>).__apiRateLimits) {
    (globalThis as Record<string, unknown>).__apiRateLimits = new Map();
  }
  const store = (globalThis as Record<string, unknown>).__apiRateLimits as Map<string, { count: number; resetAt: number }>;
  const entry = store.get(key);
  if (!entry || now > entry.resetAt) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, limit };
  }
  if (entry.count >= limit) {
    return { allowed: false, remaining: 0, limit, retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count++;
  return { allowed: true, remaining: limit - entry.count, limit };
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

// --- createApiKey for tests (returns key/hash) ---
export function createApiKeyForTest(): { key: string; keyHash: string } {
  const key = `swh_live_${Array.from({ length: 43 }, () => Math.random().toString(36).charAt(0)).join("")}`;
  const keyHash = createHash("sha256").update(key).digest("hex");
  return { key, keyHash };
}
