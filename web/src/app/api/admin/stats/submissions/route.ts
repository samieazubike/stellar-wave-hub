import { getAuthUser, hasMinRole } from "@/lib/auth";
import { getSupabase } from "@/lib/firebase";

export const dynamic = "force-dynamic";

const WEEKS = 12;
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
const PAGE_SIZE = 1000;
const APPROVAL_ACTIONS = ["approve", "feature"];

type Bucket = {
  week_start: string;
  week_end: string;
  submissions: number;
  approvals: number;
};

function startOfUtcWeek(date: Date): Date {
  const day = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  // Monday = start of week (getUTCDay: 0 = Sunday, 1 = Monday, ...)
  const daysSinceMonday = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - daysSinceMonday);
  return day;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function fetchRows(
  table: string,
  columns: string,
  since: string,
  until: string,
  actionFilter?: string[],
): Promise<Array<Record<string, unknown>>> {
  const supabase = getSupabase();
  const rows: Array<Record<string, unknown>> = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query = supabase
      .from(table)
      .select(columns)
      .gte("created_at", since)
      .lt("created_at", until);
    if (actionFilter) query = query.in("action", actionFilter);

    const { data, error } = await query
      .order("created_at", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) throw error;

    const page = (data ?? []) as unknown as Array<Record<string, unknown>>;
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
  }

  return rows;
}

function bucketIndex(
  createdAt: unknown,
  firstWeekStart: number,
): number | null {
  if (typeof createdAt !== "string") return null;
  const timestamp = new Date(createdAt).getTime();
  if (Number.isNaN(timestamp)) return null;
  const index = Math.floor((timestamp - firstWeekStart) / WEEK_MS);
  return index >= 0 && index < WEEKS ? index : null;
}

/**
 * GET /api/admin/stats/submissions
 * Weekly submission and approval counts for the last 12 UTC weeks
 * (weeks start on Monday). Submissions come from projects.created_at;
 * approvals come from moderation_log actions "approve" and "feature".
 */
export async function GET(request: Request) {
  const auth = getAuthUser(request);
  if (!auth || !hasMinRole(auth.role, "admin")) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const now = new Date();
  const currentWeekStart = startOfUtcWeek(now);
  const firstWeekStart = new Date(
    currentWeekStart.getTime() - (WEEKS - 1) * WEEK_MS,
  );
  const nextWeekStart = new Date(currentWeekStart.getTime() + WEEK_MS);
  const since = firstWeekStart.toISOString();
  const until = nextWeekStart.toISOString();
  const firstWeekStartMs = firstWeekStart.getTime();

  const buckets: Bucket[] = Array.from({ length: WEEKS }, (_, i) => {
    const start = new Date(firstWeekStart.getTime() + i * WEEK_MS);
    const end = new Date(start.getTime() + 6 * DAY_MS);
    return {
      week_start: isoDate(start),
      week_end: isoDate(end),
      submissions: 0,
      approvals: 0,
    };
  });

  try {
    const [projectRows, approvalRows] = await Promise.all([
      fetchRows("projects", "created_at", since, until),
      fetchRows(
        "moderation_log",
        "action, created_at",
        since,
        until,
        APPROVAL_ACTIONS,
      ),
    ]);

    for (const row of projectRows) {
      const index = bucketIndex(row.created_at, firstWeekStartMs);
      if (index !== null) buckets[index].submissions += 1;
    }
    for (const row of approvalRows) {
      const index = bucketIndex(row.created_at, firstWeekStartMs);
      if (index !== null) buckets[index].approvals += 1;
    }

    const totals = buckets.reduce(
      (acc, bucket) => ({
        submissions: acc.submissions + bucket.submissions,
        approvals: acc.approvals + bucket.approvals,
      }),
      { submissions: 0, approvals: 0 },
    );

    return Response.json({
      weeks: buckets,
      totals,
      window: { start: since, end: until, weeks: WEEKS },
    });
  } catch (err) {
    console.error("Submissions stats error:", err);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
