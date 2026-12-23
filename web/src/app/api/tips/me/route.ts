import { getAuthUser } from "@/lib/auth";
import { getTipHistory } from "@/lib/tips-history";

export const dynamic = "force-dynamic";

/**
 * GET /api/tips/me
 *
 * Tip history for the signed-in user, consumed by /profile:
 *   - `sent`: tips the user paid.
 *   - `received`: tips paid to projects the user submitted.
 *
 * Each entry has the amount in XLM, the project, the date, the tx hash and
 * the network (for the StellarExpert link). Amounts come from the verified
 * rows written by POST /api/tips, never from the client.
 */
export async function GET(request: Request) {
  const auth = getAuthUser(request);
  if (!auth) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const history = await getTipHistory(auth.userId);
    return Response.json(history, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("GET /api/tips/me error:", error);
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to load tip history",
      },
      { status: 500 },
    );
  }
}
