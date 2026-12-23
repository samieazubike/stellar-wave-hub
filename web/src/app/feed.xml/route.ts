import {getSupabase} from "@/lib/firebase";

export const dynamic = "force-dynamic";

type FeedProject = {
	name: string;
	slug: string;
	description: string | null;
	created_at: string;
};

function escapeXml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

function formatPubDate(value: string): string {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? new Date(0).toUTCString() : date.toUTCString();
}

export async function GET(): Promise<Response> {
	const siteUrl =
		process.env.NEXT_PUBLIC_SITE_URL || "https://stellarwavehub.com";

	try {
		const {data, error} = await getSupabase()
			.from("projects")
			.select("name,slug,description,created_at")
			.in("status", ["approved", "featured"])
			.order("created_at", {ascending: false})
			.limit(50);

		if (error) throw error;

		const projects = (data || []) as FeedProject[];
		const latestProjectDate =
			projects.length > 0
				? formatPubDate(projects[0].created_at)
				: new Date().toUTCString();

		const items = projects
			.map((project) => {
				const projectUrl = new URL(
					`/projects/${project.slug}`,
					siteUrl,
				).toString();

				return [
					"\t<item>",
					`\t\t<title>${escapeXml(project.name)}</title>`,
					`\t\t<link>${escapeXml(projectUrl)}</link>`,
					`\t\t<description>${escapeXml(project.description || "")}</description>`,
					`\t\t<guid isPermaLink="true">${escapeXml(projectUrl)}</guid>`,
					`\t\t<pubDate>${formatPubDate(project.created_at)}</pubDate>`,
					"\t</item>",
				].join("\n");
			})
			.join("\n");

		const feedUrl = new URL("/feed.xml", siteUrl).toString();
		const xml = [
			'<?xml version="1.0" encoding="UTF-8"?>',
			'<rss version="2.0">',
			"\t<channel>",
			"\t\t<title>Stellar Wave Hub - New Projects</title>",
			`\t\t<link>${escapeXml(siteUrl)}</link>`,
			`\t\t<atom:link xmlns:atom="http://www.w3.org/2005/Atom" href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
			"\t\t<description>Latest approved projects on Stellar Wave Hub</description>",
			"\t\t<language>en-us</language>",
			`\t\t<lastBuildDate>${latestProjectDate}</lastBuildDate>`,
			items,
			"\t</channel>",
			"</rss>",
		]
			.filter((line) => line !== "")
			.join("\n");

		return new Response(xml, {
			status: 200,
			headers: {
				"Content-Type": "application/rss+xml; charset=utf-8",
				"Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
			},
		});
	} catch (error) {
		console.error("Failed to generate project RSS feed:", error);
		return new Response("Failed to generate RSS feed", {
			status: 500,
			headers: {"Content-Type": "text/plain; charset=utf-8"},
		});
	}
}
