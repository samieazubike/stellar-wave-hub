export function isFeaturedActive(
	featured: number | boolean | null | undefined,
	featuredExpiresAt?: string | null,
	now: number = Date.now(),
): boolean {
	if (featured !== 1 && featured !== true) return false;
	if (!featuredExpiresAt) return true;

	const expiresAt = Date.parse(featuredExpiresAt);
	return Number.isFinite(expiresAt) && expiresAt > now;
}

export default function FeaturedBadge({
	featured,
	featuredExpiresAt,
	className = "",
}: {
	featured: number | boolean | null | undefined;
	featuredExpiresAt?: string | null;
	className?: string;
}) {
	if (!isFeaturedActive(featured, featuredExpiresAt)) return null;

	return (
		<span
			className={`featured-badge inline-flex items-center gap-1 rounded-full border border-solar/30 bg-solar/20 px-2.5 py-1 text-xs font-bold text-solar-bright ${className}`}
		>
			<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
				<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
			</svg>
			Featured
		</span>
	);
}
