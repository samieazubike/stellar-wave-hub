import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";
import { signToken } from "@/lib/auth";

const { tables } = vi.hoisted(() => ({
  tables: {
    projects: [] as Array<Record<string, unknown>>,
    moderation_log: [] as Array<Record<string, unknown>>,
  },
}));

vi.mock("@/lib/firebase", () => ({
  default: {},
  getSupabase: () => ({
    from: (table: "projects" | "moderation_log") => ({
      select: () => {
        let since: string | null = null;
        let until: string | null = null;
        let actions: string[] | null = null;
        const builder = {
          gte: (_field: string, value: string) => {
            since = value;
            return builder;
          },
          lt: (_field: string, value: string) => {
            until = value;
            return builder;
          },
          in: (_field: string, value: string[]) => {
            actions = value;
            return builder;
          },
          order: () => builder,
          range: (from: number, to: number) => {
            const sinceValue = since;
            const untilValue = until;
            const actionsValue = actions;
            let rows = [...(tables[table] ?? [])];
            if (sinceValue !== null) {
              rows = rows.filter((r) => String(r.created_at) >= sinceValue);
            }
            if (untilValue !== null) {
              rows = rows.filter((r) => String(r.created_at) < untilValue);
            }
            if (actionsValue !== null) {
              rows = rows.filter((r) => actionsValue.includes(String(r.action)));
            }
            rows.sort((a, b) =>
              String(a.created_at).localeCompare(String(b.created_at)),
            );
            return Promise.resolve({
              data: rows.slice(from, to + 1),
              error: null,
            });
          },
        };
        return builder;
      },
    }),
  }),
}));

function request(token?: string) {
  return new Request("http://localhost:3000/api/admin/stats/submissions", {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

// Monday 2026-12-07 00:00:00Z
const NOW = new Date("2026-12-09T12:00:00Z");

describe("GET /api/admin/stats/submissions", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    tables.projects = [];
    tables.moderation_log = [];
  });

  it("returns 403 for unauthenticated and non-admin users", async () => {
    expect((await GET(request())).status).toBe(403);
    const userToken = signToken({ userId: 10, role: "user" });
    expect((await GET(request(userToken))).status).toBe(403);
    const maintainerToken = signToken({ userId: 11, role: "maintainer" });
    expect((await GET(request(maintainerToken))).status).toBe(403);
  });

  it("returns 12 Monday-aligned weeks with counts matching the DB", async () => {
    const adminToken = signToken({ userId: 1, role: "admin" });

    tables.projects = [
      // Current week: 2026-12-07 (Mon) .. 2026-12-13 (Sun)
      { created_at: "2026-12-07T00:00:00.000Z" },
      { created_at: "2026-12-09T08:00:00.000Z" },
      // Previous week: 2026-11-30 .. 2026-12-06
      { created_at: "2026-12-06T23:59:59.000Z" },
      // 12th week back starts 2026-09-21
      { created_at: "2026-09-21T00:00:00.000Z" },
      // Outside the 12-week window
      { created_at: "2026-09-20T23:59:59.000Z" },
    ];
    tables.moderation_log = [
      { action: "approve", created_at: "2026-12-08T10:00:00.000Z" },
      { action: "feature", created_at: "2026-12-09T10:00:00.000Z" },
      { action: "approve", created_at: "2026-12-01T10:00:00.000Z" },
      // Non-approval actions are excluded
      { action: "reject", created_at: "2026-12-08T10:00:00.000Z" },
      { action: "delist", created_at: "2026-12-08T10:00:00.000Z" },
      // Outside the 12-week window
      { action: "approve", created_at: "2026-09-20T10:00:00.000Z" },
    ];

    const res = await GET(request(adminToken));
    expect(res.status).toBe(200);
    const body = await res.json();

    expect(body.weeks).toHaveLength(12);
    expect(body.weeks[0].week_start).toBe("2026-09-21");
    expect(body.weeks[11].week_start).toBe("2026-12-07");
    expect(body.weeks[11].week_end).toBe("2026-12-13");
    for (const week of body.weeks) {
      expect(new Date(`${week.week_start}T00:00:00Z`).getUTCDay()).toBe(1);
    }

    expect(body.weeks[11].submissions).toBe(2);
    expect(body.weeks[11].approvals).toBe(2);
    expect(body.weeks[10].submissions).toBe(1);
    expect(body.weeks[10].approvals).toBe(1);
    expect(body.weeks[0].submissions).toBe(1);
    expect(body.weeks[0].approvals).toBe(0);
    expect(body.totals).toEqual({ submissions: 4, approvals: 3 });
  });
});
