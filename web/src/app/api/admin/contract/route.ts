import { getAuthUser } from "@/lib/auth";
import { configCol } from "@/lib/db";
import { getSupabase } from "@/lib/firebase";
import { parseJsonBody } from "@/lib/validation/parse-body";
import { z } from "zod";

export const dynamic = "force-dynamic";

const contractConfigSchema = z.object({
  contractId: z.string().trim().regex(/^C[A-Z2-7]{55}$/, "Invalid Stellar contract ID"),
  network: z.enum(["testnet", "mainnet"]),
}).strict();

export async function GET() {
  try {
    const { data, error } = await getSupabase()
      .from("app_config")
      .select("key, value")
      .in("key", ["contract_id", "contract_network"]);
    if (error) throw error;

    const values = new Map<string, string>();
    for (const row of data ?? []) values.set(row.key, row.value);
    const storedContractId = values.get("contract_id");
    if (storedContractId !== undefined && !storedContractId.trim()) {
      return Response.json({ error: "Invalid contract ID configuration" }, { status: 500 });
    }
    const network =
      values.get("contract_network") ??
      (process.env.NEXT_PUBLIC_CONTRACT_NETWORK === "mainnet" ? "mainnet" : "testnet");
    if (network !== "testnet" && network !== "mainnet") {
      return Response.json({ error: "Invalid contract network configuration" }, { status: 500 });
    }

    return Response.json(
      {
        contractId:
          storedContractId?.trim() ||
          process.env.CONTRACT_ADDRESS?.trim() ||
          process.env.NEXT_PUBLIC_CONTRACT_ID?.trim() ||
          null,
        network,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load contract configuration:", error);
    return Response.json({ error: "Unable to load contract configuration" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = getAuthUser(request);
  if (!auth || auth.role !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const parsed = await parseJsonBody(request, contractConfigSchema);
  if (!parsed.success) return parsed.response;

  const updatedAt = new Date().toISOString();
  try {
    await configCol.upsert([
      { key: "contract_id", value: parsed.data.contractId, updated_at: updatedAt },
      { key: "contract_network", value: parsed.data.network, updated_at: updatedAt },
    ]);
  } catch (error) {
    console.error("Failed to update contract configuration:", error);
    return Response.json({ error: "Unable to update contract configuration" }, { status: 500 });
  }

  return Response.json(
    { contractId: parsed.data.contractId, network: parsed.data.network },
    { headers: { "Cache-Control": "no-store" } },
  );
}
