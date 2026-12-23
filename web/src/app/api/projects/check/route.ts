import { projectsCol } from "@/lib/db";
import slugify from "slugify";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const name = url.searchParams.get("name")?.trim() || "";
  const account = url.searchParams.get("account")?.trim() || "";
  const contract = url.searchParams.get("contract")?.trim() || "";
  const slug = name ? slugify(name, { lower: true, strict: true }) : "";

  try {
    const [nameMatch, slugMatch, accountMatch, contractMatch] = await Promise.all([
      name ? projectsCol.ref.where("name", "==", name).limit(1).get() : null,
      slug ? projectsCol.ref.where("slug", "==", slug).limit(1).get() : null,
      account ? projectsCol.ref.where("stellar_account_id", "==", account).limit(1).get() : null,
      contract ? projectsCol.ref.where("stellar_contract_id", "==", contract).limit(1).get() : null,
    ]);

    return Response.json({
      name: Boolean(nameMatch && !nameMatch.empty),
      slug: Boolean(slugMatch && !slugMatch.empty),
      account: Boolean(accountMatch && !accountMatch.empty),
      contract: Boolean(contractMatch && !contractMatch.empty),
    });
  } catch (error) {
    console.error("Project duplicate check error:", error);
    return Response.json({ error: "Unable to check project duplicates" }, { status: 500 });
  }
}
