import { getAuthUser } from "@/lib/auth";
import { getApiKey, upgradeApiKeyToPro, recordPayment, isPaymentRedeemed } from "@/lib/api-keys";
import { verifyStellarPayment } from "@/lib/payments";

export const dynamic = "force-dynamic";

const DEFAULT_PRICE_XLM = 25;

function getPriceXlm(): number {
  const envValue = process.env.NEXT_PUBLIC_PRICE_API_PRO_MONTH_XLM;
  if (envValue) {
    const parsed = Number(envValue);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return DEFAULT_PRICE_XLM;
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = getAuthUser(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const txHash = body?.txHash;

    if (!txHash || typeof txHash !== "string") {
      return Response.json(
        { error: "Transaction hash (txHash) is required" },
        { status: 400 },
      );
    }

    // Verify the API key exists and belongs to the user
    const apiKey = await getApiKey(id);
    if (!apiKey) {
      return Response.json({ error: "API key not found" }, { status: 404 });
    }
    if (apiKey.user_id !== auth.userId) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check if already pro
    if (apiKey.tier === "pro" && apiKey.tier_expires_at && new Date(apiKey.tier_expires_at) > new Date()) {
      return Response.json(
        { error: "API key is already on Pro tier" },
        { status: 400 },
      );
    }

    // Check if payment already redeemed
    const alreadyRedeemed = await isPaymentRedeemed(txHash);
    if (alreadyRedeemed) {
      return Response.json(
        { error: "This transaction has already been redeemed" },
        { status: 409 },
      );
    }

    const priceXlm = getPriceXlm();
    const expectedMemo = `api:${id}`;

    // Verify payment on Horizon
    let verified;
    try {
      verified = await verifyStellarPayment(txHash, priceXlm, undefined, expectedMemo);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Payment verification failed";
      return Response.json({ error: message }, { status: 400 });
    }

    // Record the payment redemption
    try {
      await recordPayment({
        txHash: verified.txHash,
        product: "api_pro",
        userId: auth.userId,
        apiKeyId: id,
        amount: priceXlm,
        sourceAddress: verified.sourceAddress,
        destinationAddress: verified.destinationAddress,
        network: verified.network,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to record payment";
      if (message.includes("already been redeemed")) {
        return Response.json({ error: message }, { status: 409 });
      }
      throw err;
    }

    // Upgrade the key to pro
    const updatedKey = await upgradeApiKeyToPro(id);

    return Response.json({
      success: true,
      apiKey: updatedKey,
      message: "API key upgraded to Pro tier for 30 days",
    });
  } catch (err) {
    console.error("Upgrade API key error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}