import { parseGithubRepo } from "@/lib/github";

const CACHE_SECONDS = 60 * 60;
const GITHUB_TIMEOUT_MS = 5_000;

type GithubRepositoryResponse = {
  description?: unknown;
  homepage?: unknown;
  name?: unknown;
  private?: unknown;
  topics?: unknown;
};

export async function GET(request: Request) {
  const url = new URL(request.url).searchParams.get("url");
  const repo = parseGithubRepo(url);
  if (!repo) {
    return Response.json(
      { error: "Provide a valid GitHub repository URL" },
      { status: 400 },
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const response = await fetch(`https://api.github.com/repos/${repo}`, {
      headers,
      signal: AbortSignal.timeout(GITHUB_TIMEOUT_MS),
      next: { revalidate: CACHE_SECONDS },
    });

    if (!response.ok) {
      const status = response.status === 404 ? 404 : 502;
      return Response.json(
        {
          error:
            response.status === 404
              ? "GitHub repository not found"
              : "GitHub is temporarily unavailable",
        },
        { status },
      );
    }

    const data = (await response.json()) as GithubRepositoryResponse;
    if (data.private === true) {
      return Response.json(
        { error: "GitHub repository not found" },
        { status: 404 },
      );
    }

    return Response.json(
      {
        name: typeof data.name === "string" ? data.name : "",
        description:
          typeof data.description === "string" ? data.description : "",
        website_url: typeof data.homepage === "string" ? data.homepage : "",
        topics: Array.isArray(data.topics)
          ? data.topics.filter(
              (topic): topic is string => typeof topic === "string",
            )
          : [],
      },
      {
        headers: {
          "Cache-Control": `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=${CACHE_SECONDS}`,
        },
      },
    );
  } catch (error) {
    const timedOut =
      error instanceof Error && error.name === "TimeoutError";
    return Response.json(
      {
        error: timedOut
          ? "GitHub request timed out"
          : "Unable to reach GitHub",
      },
      { status: timedOut ? 504 : 502 },
    );
  }
}
