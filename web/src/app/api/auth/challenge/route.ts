import { randomBytes } from "crypto";
import { Networks } from "@stellar/stellar-sdk";
import firestore from "@/lib/firebase";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/rate-limit";
import { buildChallengeTransaction } from "@/lib/owner-verification";
export const dynamic = "force-dynamic";

function challengesCol() { return firestore.collection("auth_challenges"); }

export async function GET(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`challenge:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) return rateLimitExceededResponse(rl.retryAfterSeconds);

  const url = new URL(request.url);
  const publicKey = url.searchParams.get("publicKey");

  if (!publicKey || publicKey.length !== 56 || !publicKey.startsWith("G")) {
    return Response.json({ error: "Valid Stellar public key required" }, { status: 400 });
  }

  const nonce = randomBytes(32).toString("hex");

  // Build a minimal auth transaction the user must sign to prove wallet ownership
  const challengeXdr = buildChallengeTransaction(publicKey, nonce);

  // Store challenge with 5-minute TTL
  // Using 'challenge' column to store the XDR (matches existing Supabase schema)
  await challengesCol().doc(publicKey).set({
    publicKey,
    challenge: challengeXdr,
    nonce,
    created_at: Date.now(),
    expires_at: Date.now() + 5 * 60 * 1000,
  });

  return Response.json({
    challengeXdr,
    networkPassphrase: Networks.TESTNET,
  });
}
