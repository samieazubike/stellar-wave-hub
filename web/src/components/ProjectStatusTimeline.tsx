"use client";

export interface ProjectStatusTimelineProps {
	created_at: string;
	updated_at?: string | null;
	status: string;
	rejection_reason?: string | null;
}

type StepState = "completed" | "current" | "upcoming" | "rejected";

interface TimelineStep {
	id: "submitted" | "in_review" | "outcome";
	label: string;
	state: StepState;
	isCurrent: boolean;
	dateIso?: string | null;
	dateLabel?: string | null;
	sublabel?: string | null;
}

export function formatTimelineDate(value?: string | null): string | null {
	if (!value) return null;
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) return null;
	return parsed.toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
		timeZone: "UTC",
	});
}

function isDistinctValidTimestamp(
	a?: string | null,
	b?: string | null,
): boolean {
	if (!a || !b) return false;
	const timeA = new Date(a).getTime();
	const timeB = new Date(b).getTime();
	if (Number.isNaN(timeA) || Number.isNaN(timeB)) return false;
	return timeA !== timeB;
}

export function buildStatusTimelineSteps({
	created_at,
	updated_at,
	status,
}: Pick<
	ProjectStatusTimelineProps,
	"created_at" | "updated_at" | "status"
>): TimelineStep[] {
	const normalized = status.trim().toLowerCase();
	const submittedDate = formatTimelineDate(created_at);
	const updatedDate = formatTimelineDate(updated_at);

	const isApproved = normalized === "approved" || normalized === "featured";
	const isRejected = normalized === "rejected" || normalized === "delisted";

	const submittedStep: TimelineStep = {
		id: "submitted",
		label: "Submitted",
		state: "completed",
		isCurrent: false,
		dateIso: submittedDate ? created_at : null,
		dateLabel: submittedDate,
	};

	if (isApproved) {
		return [
			submittedStep,
			{
				id: "in_review",
				label: "In review",
				state: "completed",
				isCurrent: false,
				sublabel: "Reviewed",
			},
			{
				id: "outcome",
				label: normalized === "featured" ? "Approved (Featured)" : "Approved",
				state: "completed",
				isCurrent: true,
				dateIso: updatedDate ? updated_at : null,
				dateLabel: updatedDate,
			},
		];
	}

	if (isRejected) {
		return [
			submittedStep,
			{
				id: "in_review",
				label: "In review",
				state: "completed",
				isCurrent: false,
				sublabel: "Reviewed",
			},
			{
				id: "outcome",
				label: normalized === "delisted" ? "Delisted" : "Rejected",
				state: "rejected",
				isCurrent: true,
				dateIso: updatedDate ? updated_at : null,
				dateLabel: updatedDate,
			},
		];
	}

	const hasUpdatedReviewTime =
		updatedDate !== null && isDistinctValidTimestamp(created_at, updated_at);

	return [
		submittedStep,
		{
			id: "in_review",
			label: "In review",
			state: "current",
			isCurrent: true,
			dateIso: hasUpdatedReviewTime ? updated_at : null,
			dateLabel: hasUpdatedReviewTime ? updatedDate : null,
			sublabel: hasUpdatedReviewTime ? null : "Awaiting review",
		},
		{
			id: "outcome",
			label: "Approved / Rejected",
			state: "upcoming",
			isCurrent: false,
			sublabel: "Pending",
		},
	];
}

function StepIcon({state, isCurrent}: {state: StepState; isCurrent: boolean}) {
	if (state === "rejected") {
		return (
			<span
				aria-hidden="true"
				className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-supernova/60 bg-supernova/20 text-supernova ring-4 ring-supernova/10"
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2.5"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<path d="M18 6 6 18" />
					<path d="m6 6 12 12" />
				</svg>
			</span>
		);
	}

	if (state === "completed") {
		return (
			<span
				aria-hidden="true"
				className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-aurora/60 bg-aurora/20 text-aurora-bright ${
					isCurrent ? "ring-4 ring-aurora/10" : ""
				}`}
			>
				<svg
					width="12"
					height="12"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					strokeWidth="2.5"
					strokeLinecap="round"
					strokeLinejoin="round"
				>
					<polyline points="20 6 9 17 4 12" />
				</svg>
			</span>
		);
	}

	if (state === "current") {
		return (
			<span
				aria-hidden="true"
				className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-solar/60 bg-solar/20 text-solar-bright ring-4 ring-solar/10"
			>
				<span className="h-2 w-2 rounded-full bg-solar-bright" />
			</span>
		);
	}

	return (
		<span
			aria-hidden="true"
			className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-dust/60 bg-cosmos/70 text-dust"
		>
			<span className="h-1.5 w-1.5 rounded-full bg-dust" />
		</span>
	);
}

function getConnectorClass(nextStep: TimelineStep): string {
	if (nextStep.state === "completed") return "bg-aurora/50";
	if (nextStep.state === "current") return "bg-solar/50";
	if (nextStep.state === "rejected") return "bg-supernova/50";
	return "bg-dust/40";
}

function getLabelClass(step: TimelineStep): string {
	if (step.state === "rejected") return "text-supernova font-semibold";
	if (step.isCurrent && step.state === "completed") {
		return "text-aurora-bright font-semibold";
	}
	if (step.state === "current") return "text-solar-bright font-semibold";
	if (step.state === "completed") return "text-starlight font-medium";
	return "text-ash";
}

export function ProjectStatusTimeline({
	created_at,
	updated_at,
	status,
	rejection_reason,
}: ProjectStatusTimelineProps) {
	const steps = buildStatusTimelineSteps({created_at, updated_at, status});
	const trimmedReason = rejection_reason?.trim() || "";

	return (
		<div className="w-full border-t border-dust/30 pt-4 mt-1">
			<ol
				aria-label="Project status timeline"
				className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-0"
			>
				{steps.map((step, index) => {
					const nextStep = steps[index + 1];
					return (
						<li
							key={step.id}
							aria-current={step.isCurrent ? "step" : undefined}
							className="relative flex items-start gap-3 sm:flex-col sm:gap-2"
						>
							<div className="relative flex items-center sm:w-full">
								<StepIcon state={step.state} isCurrent={step.isCurrent} />
								{nextStep && (
									<div
										aria-hidden="true"
										className={`hidden sm:block h-0.5 flex-1 mx-2 rounded-full ${getConnectorClass(
											nextStep,
										)}`}
									/>
								)}
							</div>
							<div className="min-w-0 sm:pr-4">
								<p className={`text-xs leading-tight ${getLabelClass(step)}`}>
									{step.label}
								</p>
								{step.dateLabel ? (
									<time
										dateTime={step.dateIso ?? undefined}
										className="block text-[11px] text-ash mt-0.5"
									>
										{step.dateLabel}
									</time>
								) : step.sublabel ? (
									<p className="text-[11px] text-ash/80 mt-0.5">
										{step.sublabel}
									</p>
								) : null}
							</div>
						</li>
					);
				})}
			</ol>

			{trimmedReason && (
				<div
					role="note"
					className="mt-3 rounded-xl border border-supernova/30 bg-supernova/10 px-3.5 py-2.5 text-xs sm:text-sm text-supernova"
				>
					<span className="font-semibold">Rejection reason:</span>{" "}
					{trimmedReason}
				</div>
			)}
		</div>
	);
}
