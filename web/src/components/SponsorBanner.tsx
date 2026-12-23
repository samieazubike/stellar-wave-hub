"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";

interface CategorySponsor {
	id: number;
	name: string;
	tagline: string | null;
	logo_url: string | null;
	url: string | null;
}

interface SponsorBannerProps {
	category: string;
}

/**
 * Shows the current sponsor for the category Explore is filtered by.
 * Renders nothing when not on a category filter. When a sponsor is active it
 * displays a clearly labelled "Sponsored" banner with the sponsor's logo,
 * tagline and link; otherwise it offers a "Sponsor this category" link.
 */
export default function SponsorBanner({ category }: SponsorBannerProps) {
	const [sponsor, setSponsor] = useState<CategorySponsor | null>(null);
	const [loading, setLoading] = useState(false);

	useEffect(() => {
		if (category === "All") {
			setSponsor(null);
			setLoading(false);
			return;
		}

		let cancelled = false;
		setLoading(true);

		fetch(`/api/sponsors/category/${encodeURIComponent(category)}`, {
			cache: "no-store",
		})
			.then(async (res) => {
				if (!res.ok) {
					setSponsor(null);
					return null;
				}
				return res.json();
			})
			.then((data) => {
				if (cancelled) return;
				const raw = data as { sponsor?: CategorySponsor | null } | null;
				setSponsor(raw?.sponsor ?? null);
				setLoading(false);
			})
			.catch(() => {
				if (!cancelled) {
					setSponsor(null);
					setLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [category]);

	if (category === "All" || loading) return null;

	const link = sponsor?.url ?? `/pricing?category=${encodeURIComponent(category)}`;

	if (!sponsor) {
		return (
			<div className="glass rounded-2xl border border-dust/30 p-4 text-center">
				<p className="text-xs font-semibold uppercase tracking-wider text-ash mb-2">
					Open category sponsorship
				</p>
				<Link
					href={link}
					className="inline-flex items-center gap-1.5 rounded-xl border border-dust/30 bg-stardust/50 px-4 py-2 text-sm font-medium text-moonlight hover:bg-stardust hover:text-starlight transition-colors"
				>
					Sponsor this category
					<svg
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
						aria-hidden="true"
					>
						<path d="m9 18 6-6-6-6" />
					</svg>
				</Link>
			</div>
		);
	}

	return (
		<a
			href={link}
			target="_blank"
			rel="noopener noreferrer"
			className="glass rounded-2xl border border-solar/40 p-4 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors hover:border-solar/60"
		>
			<div className="flex items-center gap-2">
				<span className="text-[10px] font-bold uppercase tracking-wider text-solar-bright bg-solar/20 border border-solar/30 px-2 py-0.5 rounded-full">
					Sponsored
				</span>
			</div>
			<div className="shrink-0 flex items-center justify-center">
				{sponsor.logo_url ? (
					<Image
						src={sponsor.logo_url}
						alt={`${sponsor.name} logo`}
						width={40}
						height={40}
						className="rounded-xl w-10 h-10 object-cover"
					/>
				) : (
					<div className="w-10 h-10 rounded-xl bg-gradient-to-br from-nova/30 to-plasma/30 border border-nova/20 flex items-center justify-center text-sm font-bold text-nova-bright">
						{sponsor.name.trim().slice(0, 1).toUpperCase()}
					</div>
				)}
			</div>
			<div className="min-w-0 flex-1">
				<h3 className="font-semibold text-starlight truncate">
					{sponsor.name}
				</h3>
				{sponsor.tagline && (
					<p className="text-xs text-moonlight/80 leading-tight line-clamp-2">
						{sponsor.tagline}
					</p>
				)}
			</div>
			<svg
				width="16"
				height="16"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				strokeLinecap="round"
				strokeLinejoin="round"
				className="shrink-0 text-ash"
				aria-hidden="true"
			>
				<path d="m9 18 6-6-6-6" />
			</svg>
		</a>
	);
}
