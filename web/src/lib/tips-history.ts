/**
 * Server-side tip history for the signed-in user (#473).
 *
 * Tips are the `payments` rows with product = 'tip' recorded by /api/tips.
 * "Sent" tips belong to the user; "received" tips went to a project the user
 * submitted. Reviews are not a tip target in the payments table, so they are
 * not listed here.
 */

import { getSupabase } from "@/lib/firebase";

/** How many rows each tab keeps. */
export const TIP_HISTORY_LIMIT = 100;

export interface TipProjectRef {
  id: number;
  name: string;
  slug: string;
}

export interface TipHistoryEntry {
  tx_hash: string;
  /** XLM amount verified on Horizon. */
  amount_xlm: number;
  created_at: string;
  /** "mainnet" or "testnet" — used to build the StellarExpert link. */
  network: string;
  /** Project the tip belongs to. Null when the project was deleted. */
  project: TipProjectRef | null;
}

export interface TipHistory {
  sent: TipHistoryEntry[];
  received: TipHistoryEntry[];
}

const EMPTY_HISTORY: TipHistory = { sent: [], received: [] };

const PAYMENT_COLUMNS = "tx_hash, amount, created_at, network, project_id";

type PaymentRow = {
  tx_hash?: string | null;
  amount?: number | string | null;
  created_at?: string | null;
  network?: string | null;
  project_id?: number | string | null;
};

type ProjectRow = {
  numericId?: number | string | null;
  name?: string | null;
  slug?: string | null;
};

function toProjectRef(row: ProjectRow | undefined): TipProjectRef | null {
  if (!row) return null;
  const id = Number(row.numericId);
  if (!Number.isInteger(id) || id <= 0) return null;
  return {
    id,
    name: String(row.name ?? "Unknown project"),
    slug: String(row.slug ?? ""),
  };
}

function toEntry(
  row: PaymentRow,
  projects: Map<number, TipProjectRef>,
): TipHistoryEntry | null {
  const txHash = typeof row.tx_hash === "string" ? row.tx_hash : "";
  const amount = Number(row.amount);
  if (!txHash || !Number.isFinite(amount) || amount <= 0) return null;

  const projectId = Number(row.project_id);
  return {
    tx_hash: txHash,
    amount_xlm: amount,
    created_at: row.created_at ?? "",
    network: row.network === "mainnet" ? "mainnet" : "testnet",
    project: projects.get(projectId) ?? null,
  };
}

/**
 * Load the tips the user sent and the tips their projects received.
 * Returns empty lists for an invalid user id instead of throwing.
 */
export async function getTipHistory(
  userId: number | string | null | undefined,
): Promise<TipHistory> {
  const id = Number(userId);
  if (!Number.isInteger(id) || id <= 0) return EMPTY_HISTORY;

  const supabase = getSupabase();

  const [sentResult, ownedProjectsResult] = await Promise.all([
    supabase
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("product", "tip")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(TIP_HISTORY_LIMIT),
    supabase.from("projects").select("numericId, name, slug").eq("user_id", id),
  ]);

  if (sentResult.error) {
    throw new Error(`Failed to load sent tips: ${sentResult.error.message}`);
  }
  if (ownedProjectsResult.error) {
    throw new Error(
      `Failed to load projects for received tips: ${ownedProjectsResult.error.message}`,
    );
  }

  const projects = new Map<number, TipProjectRef>();
  const ownedIds: number[] = [];
  for (const row of (ownedProjectsResult.data ?? []) as ProjectRow[]) {
    const ref = toProjectRef(row);
    if (!ref) continue;
    projects.set(ref.id, ref);
    ownedIds.push(ref.id);
  }

  let receivedRows: PaymentRow[] = [];
  if (ownedIds.length > 0) {
    const receivedResult = await supabase
      .from("payments")
      .select(PAYMENT_COLUMNS)
      .eq("product", "tip")
      .in("project_id", ownedIds)
      .order("created_at", { ascending: false })
      .limit(TIP_HISTORY_LIMIT);

    if (receivedResult.error) {
      throw new Error(
        `Failed to load received tips: ${receivedResult.error.message}`,
      );
    }
    receivedRows = (receivedResult.data ?? []) as PaymentRow[];
  }

  // Sent tips can point at projects the user does not own, so fetch any
  // project names we do not have yet in one more query.
  const sentRows = (sentResult.data ?? []) as PaymentRow[];
  const missingIds = sentRows
    .map((row) => Number(row.project_id))
    .filter(
      (projectId) =>
        Number.isInteger(projectId) && projectId > 0 && !projects.has(projectId),
    );

  if (missingIds.length > 0) {
    const { data, error } = await supabase
      .from("projects")
      .select("numericId, name, slug")
      .in("numericId", [...new Set(missingIds)]);

    if (error) {
      throw new Error(`Failed to load tipped projects: ${error.message}`);
    }
    for (const row of (data ?? []) as ProjectRow[]) {
      const ref = toProjectRef(row);
      if (ref) projects.set(ref.id, ref);
    }
  }

  const sent = sentRows
    .map((row) => toEntry(row, projects))
    .filter((entry): entry is TipHistoryEntry => entry !== null);
  const received = receivedRows
    .map((row) => toEntry(row, projects))
    .filter((entry): entry is TipHistoryEntry => entry !== null);

  return { sent, received };
}
