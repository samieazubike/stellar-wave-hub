import { getAuthUser, hasMinRole } from "@/lib/auth";
import { getSupabase } from "@/lib/firebase";
import { parseJsonBody } from "@/lib/validation/parse-body";
import { updatePromoCodeSchema } from "@/lib/validation/schemas/promo-codes";

export const dynamic = "force-dynamic";

function normalizeCode(code: string): string {
  return decodeURIComponent(code).trim().toUpperCase();
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const auth = getAuthUser(request);
  if (!auth || !hasMinRole(auth.role, "admin")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const parsed = await parseJsonBody(request, updatePromoCodeSchema);
    if (!parsed.success) return parsed.response;

    const { code } = await context.params;
    const formattedCode = normalizeCode(code);
    if (!formattedCode) {
      return Response.json({ error: "Promo code is required" }, { status: 400 });
    }

    const { data, error } = await getSupabase()
      .from("promo_codes")
      .update(parsed.data)
      .ilike("code", formattedCode)
      .select("*")
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return Response.json({ error: "Promo code not found" }, { status: 404 });
    }

    return Response.json({ promoCode: data });
  } catch (err) {
    console.error("Update promo code error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const auth = getAuthUser(request);
  if (!auth || !hasMinRole(auth.role, "admin")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { code } = await context.params;
    const formattedCode = normalizeCode(code);
    if (!formattedCode) {
      return Response.json({ error: "Promo code is required" }, { status: 400 });
    }

    const { error } = await getSupabase()
      .from("promo_codes")
      .delete()
      .ilike("code", formattedCode);

    if (error) throw error;
    return Response.json({ success: true });
  } catch (err) {
    console.error("Delete promo code error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
