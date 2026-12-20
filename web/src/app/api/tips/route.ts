import { getAuthUser } from "@/lib/auth";
import { getSupabase } from "@/lib/firebase";
import { parseJsonBody } from "@/lib/validation/parse-body";
import { createTipSchema } from "@/lib/validation/schemas/tips";
import { verifyStellarPayment } from "@/lib/payments";
import { verifyTipPayment } from "@/lib/tips";
import { revalidatePublicProjectCache } from "@/lib/public-project-cache";

export const dynamic = "force-dynamic";

async function recordReviewTip(
  supabase: ReturnType<typeof getSupabase>,
  userId: number,
  ratingId: number,
  txHash: string,
): Promise<Response> {
  const { data: rating, error: ratingError } = await supabase
    .from("ratings")
    .select("numericId, project_id, user_id")
    .eq("numericId", ratingId)
    .maybeSingle();

  if (ratingError) throw ratingError;
  if (!rating) return Response.json({ error: "Review not found" }, { status: 404 });

  const { data: reviewer, error: reviewerError } = await supabase
    .from("users")
    .select("stellar_address")
    .eq("numericId", rating.user_id)
    .maybeSingle();

  if (reviewerError) throw reviewerError;
  const destination =
    typeof reviewer?.stellar_address === "string"
      ? reviewer.stellar_address.trim()
      : "";
  if (!destination) {
    return Response.json(
      { error: "This reviewer has no Stellar wallet linked." },
      { status: 422 },
    );
  }

  const memo = `rtip:${ratingId}`;
  let payment;
  try {
    payment = await verifyStellarPayment({
      txHash,
      destination,
      minAmountXlm: 1,
      memo,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Payment verification failed.";
    return Response.json({ error: message }, { status: 422 });
  }

  const { data: existing, error: existingError } = await supabase
    .from("payments")
    .select("id, product, ref_id, amount")
    .eq("tx_hash", payment.txHash)
    .maybeSingle();

  if (existingError) throw existingError;
  if (existing) {
    if (existing.product === "review_tip" && Number(existing.ref_id) === ratingId) {
      return Response.json(
        {
          message: "Tip recorded successfully.",
          payment_id: existing.id,
          amount_xlm: existing.amount,
          tx_hash: payment.txHash,
        },
        { status: 200 },
      );
    }
    return Response.json(
      { error: "This transaction has already been recorded." },
      { status: 409 },
    );
  }

  const { data: inserted, error: insertError } = await supabase
    .from("payments")
    .insert({
      tx_hash: payment.txHash,
      product: "review_tip",
      user_id: userId,
      project_id: Number(rating.project_id),
      ref_id: ratingId,
      amount: payment.amountXlm,
      duration_days: null,
      source_address: payment.sourceAddress,
      destination_address: payment.destinationAddress,
      network: payment.network,
      created_at: new Date().toISOString(),
    })
    .select("id")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      const { data: redeemed, error: lookupError } = await supabase
        .from("payments")
        .select("id, product, ref_id, amount")
        .eq("tx_hash", payment.txHash)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (redeemed?.product === "review_tip" && Number(redeemed.ref_id) === ratingId) {
        return Response.json(
          {
            message: "Tip recorded successfully.",
            payment_id: redeemed.id,
            amount_xlm: redeemed.amount,
            tx_hash: payment.txHash,
          },
          { status: 200 },
        );
      }
      return Response.json(
        { error: "This transaction has already been recorded." },
        { status: 409 },
      );
    }
    throw insertError;
  }

  return Response.json(
    {
      message: "Tip recorded successfully.",
      payment_id: inserted.id,
      amount_xlm: payment.amountXlm,
      from: payment.sourceAddress,
      to: payment.destinationAddress,
      memo,
      tx_hash: payment.txHash,
    },
    { status: 201 },
  );
}

/**
 * POST /api/tips
 *
 * Body: { project_id, tx_hash } for project tips, or { rating_id, tx_hash } for review tips.
 *
 * Flow:
 *   1. Authenticate the caller (JWT required).
 *   2. Validate the request body with Zod.
 *   3. Resolve the project's or reviewer's wallet from Supabase.
 *   4. Verify the Stellar payment on Horizon; amount and destination are never
 *      trusted from the client.
 *   5. Record the payment with the unique transaction hash as the replay guard.
 */
export async function POST(request: Request) {
  // ── 1. Auth ────────────────────────────────────────────────────────────────
  const auth = getAuthUser(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ── 2. Validate body ───────────────────────────────────────────────────────
  const parsed = await parseJsonBody(request, createTipSchema);
  if (!parsed.success) return parsed.response;

  const { project_id, rating_id, tx_hash } = parsed.data;

  const supabase = getSupabase();

  try {
    if (rating_id !== undefined) {
      return await recordReviewTip(supabase, auth.userId, rating_id, tx_hash);
    }
    if (project_id === undefined) {
      return Response.json({ error: "Project ID is required." }, { status: 400 });
    }

    // ── 3. Load project ──────────────────────────────────────────────────────
    const { data: project, error: projError } = await supabase
      .from("projects")
      .select("numericId, name, slug, stellar_account_id, status")
      .eq("numericId", project_id)
      .maybeSingle();

    if (projError) throw projError;
    if (!project) {
      return Response.json({ error: "Project not found" }, { status: 404 });
    }

    if (!project.stellar_account_id) {
      return Response.json(
        { error: "This project has no Stellar account linked and cannot receive tips." },
        { status: 422 },
      );
    }

    // ── 4. Verify on Horizon ─────────────────────────────────────────────────
    // Minimum tip: 1 XLM. We don't prescribe a fixed amount — anything ≥ 1 XLM
    // that arrives at the project's account with a "tip:" memo qualifies.
    let payment;
    try {
      payment = await verifyTipPayment(tx_hash, {
        destination: project.stellar_account_id,
        minAmountXlm: 1,
        memoPrefix: "tip:",
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Payment verification failed.";
      return Response.json({ error: msg }, { status: 422 });
    }

    // ── 5. Replay guard ──────────────────────────────────────────────────────
    const { data: existing } = await supabase
      .from("payments")
      .select("id")
      .eq("tx_hash", tx_hash)
      .maybeSingle();

    if (existing) {
      return Response.json(
        { error: "This transaction has already been recorded." },
        { status: 409 },
      );
    }

    // ── 6. Record the tip ────────────────────────────────────────────────────
    const { data: inserted, error: insertError } = await supabase
      .from("payments")
      .insert({
        // Columns follow the shared payments table (202610220930_create_payments_table.sql).
        tx_hash: payment.tx_hash,
        product: "tip",
        user_id: auth.userId,
        project_id,
        amount: payment.amount,
        duration_days: null,
        source_address: payment.from,
        destination_address: payment.to,
        network:
          process.env.NEXT_PUBLIC_CONTRACT_NETWORK === "mainnet" ? "mainnet" : "testnet",
        created_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (insertError) {
      // Unique constraint violation means concurrent request already inserted it
      if (insertError.code === "23505") {
        return Response.json(
          { error: "This transaction has already been recorded." },
          { status: 409 },
        );
      }
      throw insertError;
    }

    revalidatePublicProjectCache();

    return Response.json(
      {
        message: "Tip recorded successfully.",
        payment_id: inserted.id,
        amount_xlm: payment.amount,
        from: payment.from,
        to: payment.to,
        memo: payment.memo,
        tx_hash: payment.tx_hash,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("POST /api/tips error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
