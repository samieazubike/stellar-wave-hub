import firestore from "@/lib/firebase";
import { usersCol, nextId } from "@/lib/db";
import { signToken } from "@/lib/auth";
import { verifySignedChallenge } from "@/lib/owner-verification";
import { parseJsonBody } from "@/lib/validation/parse-body";
import { walletAuthSchema } from "@/lib/validation/schemas/auth";
import { checkRateLimit, getClientIp, rateLimitExceededResponse } from "@/lib/rate-limit";
export const dynamic = "force-dynamic";

function challengesCol() { return firestore.collection("auth_challenges"); }

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`wallet:${ip}`, { limit: 20, windowMs: 60_000 });
  if (!rl.allowed) return rateLimitExceededResponse(rl.retryAfterSeconds);

  const parsed = await parseJsonBody(request, walletAuthSchema);
  if (!parsed.success) return parsed.response;

  const { publicKey, signedXdr } = parsed.data;

  try {

    // Retrieve and validate challenge
    const challengeDoc = await challengesCol().doc(publicKey).get();
    if (!challengeDoc.exists) {
      return Response.json({ error: "No challenge found. Request a new one." }, { status: 400 });
    }

    const challengeData = challengeDoc.data()!;
    if (Date.now() > (challengeData.expires_at as number)) {
      await challengesCol().doc(publicKey).delete();
      return Response.json({ error: "Challenge expired. Request a new one." }, { status: 400 });
    }

    // Verify the signed transaction was signed by the claimed public key
    const userSigned = verifySignedChallenge(signedXdr, publicKey);

    if (!userSigned) {
      return Response.json({ error: "Invalid signature — transaction not signed by wallet" }, { status: 401 });
    }

    // Clean up used challenge
    await challengesCol().doc(publicKey).delete();

    // Find or create user by stellar_address
    let user;
    const existingSnap = await usersCol.ref
      .where("stellar_address", "==", publicKey)
      .limit(1)
      .get();

    if (!existingSnap.empty) {
      const userData = existingSnap.docs[0].data();
      user = {
        id: userData.numericId,
        username: userData.username,
        email: userData.email,
        role: userData.role,
        stellar_address: userData.stellar_address,
        github_url: userData.github_url,
        bio: userData.bio,
      };
    } else {
      const numericId = await nextId("users");
      const shortKey = publicKey.slice(0, 8);
      const username = `stellar_${shortKey.toLowerCase()}`;

      const newUser = {
        numericId,
        username,
        email: null,
        password_hash: null,
        role: "contributor",
        stellar_address: publicKey,
        github_url: null,
        bio: null,
        auth_method: "wallet",
        created_at: new Date().toISOString(),
      };

      await usersCol.ref.doc(String(numericId)).set(newUser);

      user = {
        id: numericId,
        username,
        email: null,
        role: "contributor",
        stellar_address: publicKey,
        github_url: null,
        bio: null,
      };
    }

    const token = signToken({ userId: user.id as number, role: user.role as string });

    return Response.json({ token, user });
  } catch (err) {
    console.error("Wallet auth error:", err);
    return Response.json({ error: "Authentication failed" }, { status: 500 });
  }
}
