"use client";

import { useQuery } from "@tanstack/react-query";

interface WeeklyBucket {
  week_start: string;
  week_end: string;
  submissions: number;
  approvals: number;
}

interface SubmissionsStatsResponse {
  weeks: WeeklyBucket[];
  totals: { submissions: number; approvals: number };
  window: { start: string; end: string; weeks: number };
}

function formatWeekLabel(weekStart: string): string {
  const date = new Date(`${weekStart}T00:00:00Z`);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function SubmissionsPerWeekChart({ token }: { token: string | null }) {
  const statsQuery = useQuery<SubmissionsStatsResponse>({
    queryKey: ["admin", "submissions-per-week"],
    enabled: !!token,
    queryFn: async () => {
      const res = await fetch("/api/admin/stats/submissions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load submission stats");
      }
      return data as SubmissionsStatsResponse;
    },
  });

  const weeks = statsQuery.data?.weeks ?? [];
  const totals = statsQuery.data?.totals ?? { submissions: 0, approvals: 0 };

  const width = 760;
  const height = 260;
  const padding = { left: 36, right: 16, top: 16, bottom: 36 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxValue = Math.max(
    ...weeks.map((week) => Math.max(week.submissions, week.approvals)),
    1,
  );
  const groupWidth = weeks.length > 0 ? plotWidth / weeks.length : plotWidth;
  const barWidth = Math.max(4, Math.min(18, groupWidth * 0.28));
  const barGap = Math.max(2, Math.min(6, groupWidth * 0.08));
  const y = (value: number) =>
    padding.top + plotHeight - (value / maxValue) * plotHeight;

  return (
    <section
      className="glass rounded-2xl p-5 sm:p-6 mb-8"
      aria-labelledby="submissions-chart-title"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-ash mb-1">
            Last 12 weeks
          </p>
          <h3
            id="submissions-chart-title"
            className="font-semibold text-starlight"
          >
            Submissions &amp; approvals per week
          </h3>
        </div>
        <div className="flex items-center gap-4 text-xs text-ash">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-plasma-bright" />
            Submissions ({totals.submissions})
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-sm bg-aurora-bright" />
            Approvals ({totals.approvals})
          </span>
        </div>
      </div>

      {statsQuery.isError ? (
        <div
          role="alert"
          className="rounded-xl border border-supernova/20 bg-supernova/10 px-4 py-3 text-sm text-supernova"
        >
          {statsQuery.error instanceof Error
            ? statsQuery.error.message
            : "Failed to load submission stats"}
        </div>
      ) : statsQuery.isLoading ? (
        <div
          className="skeleton h-56 rounded-xl"
          aria-label="Loading submissions chart"
        />
      ) : (
        <div className="overflow-x-auto">
          <svg
            className="w-full min-w-[560px]"
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label="Bar chart of submissions and approvals per week over the last 12 weeks"
          >
            {[0, 0.5, 1].map((fraction) => {
              const tickValue = Math.round(maxValue * fraction);
              const tickY = y(tickValue);
              return (
                <g key={fraction}>
                  <line
                    x1={padding.left}
                    y1={tickY}
                    x2={width - padding.right}
                    y2={tickY}
                    stroke="rgba(148,163,184,0.14)"
                    strokeDasharray={fraction === 0 ? undefined : "3 6"}
                  />
                  <text
                    x={padding.left - 8}
                    y={tickY + 4}
                    textAnchor="end"
                    fill="#8994a8"
                    fontSize="10"
                  >
                    {tickValue}
                  </text>
                </g>
              );
            })}

            {weeks.map((week, index) => {
              const groupX = padding.left + index * groupWidth;
              const centerX = groupX + groupWidth / 2;
              const submissionsX = centerX - barGap / 2 - barWidth;
              const approvalsX = centerX + barGap / 2;
              const submissionsHeight = padding.top + plotHeight - y(week.submissions);
              const approvalsHeight = padding.top + plotHeight - y(week.approvals);

              return (
                <g key={week.week_start}>
                  <rect
                    x={submissionsX}
                    y={y(week.submissions)}
                    width={barWidth}
                    height={Math.max(0, submissionsHeight)}
                    rx="2"
                    fill="var(--plasma-bright, #22d3ee)"
                    opacity="0.85"
                  >
                    <title>{`Week of ${week.week_start}: ${week.submissions} submissions`}</title>
                  </rect>
                  <rect
                    x={approvalsX}
                    y={y(week.approvals)}
                    width={barWidth}
                    height={Math.max(0, approvalsHeight)}
                    rx="2"
                    fill="var(--aurora-bright, #34d399)"
                    opacity="0.85"
                  >
                    <title>{`Week of ${week.week_start}: ${week.approvals} approvals`}</title>
                  </rect>
                  <text
                    x={centerX}
                    y={height - 12}
                    textAnchor="middle"
                    fill="#8994a8"
                    fontSize="10"
                  >
                    {formatWeekLabel(week.week_start)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

export default SubmissionsPerWeekChart;
