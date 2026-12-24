import {describe, expect, it} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {
	ProjectStatusTimeline,
	buildStatusTimelineSteps,
	formatTimelineDate,
} from "./ProjectStatusTimeline";

describe("formatTimelineDate", () => {
	it("formats valid ISO dates deterministically in UTC", () => {
		expect(formatTimelineDate("2026-01-15T10:30:00.000Z")).toBe(
			"Jan 15, 2026",
		);
	});

	it("returns null for missing or invalid dates", () => {
		expect(formatTimelineDate(null)).toBeNull();
		expect(formatTimelineDate(undefined)).toBeNull();
		expect(formatTimelineDate("not-a-date")).toBeNull();
	});
});

describe("buildStatusTimelineSteps", () => {
	it("marks In review as the current step for submitted projects", () => {
		const steps = buildStatusTimelineSteps({
			created_at: "2026-02-01T08:00:00.000Z",
			updated_at: "2026-02-01T08:00:00.000Z",
			status: "submitted",
		});

		expect(steps.map((s) => s.label)).toEqual([
			"Submitted",
			"In review",
			"Approved / Rejected",
		]);
		expect(steps[0]).toMatchObject({
			state: "completed",
			isCurrent: false,
			dateLabel: "Feb 1, 2026",
		});
		expect(steps[1]).toMatchObject({
			state: "current",
			isCurrent: true,
			sublabel: "Awaiting review",
		});
		expect(steps[2]).toMatchObject({
			state: "upcoming",
			isCurrent: false,
		});
	});

	it("shows updated_at on In review when the submitted project was updated later", () => {
		const steps = buildStatusTimelineSteps({
			created_at: "2026-02-01T08:00:00.000Z",
			updated_at: "2026-02-03T12:00:00.000Z",
			status: "submitted",
		});

		expect(steps[1]).toMatchObject({
			state: "current",
			isCurrent: true,
			dateLabel: "Feb 3, 2026",
		});
	});

	it("marks Approved as current with updated_at for approved projects", () => {
		const steps = buildStatusTimelineSteps({
			created_at: "2026-02-01T08:00:00.000Z",
			updated_at: "2026-02-04T14:00:00.000Z",
			status: "approved",
		});

		expect(steps.map((s) => s.label)).toEqual([
			"Submitted",
			"In review",
			"Approved",
		]);
		expect(steps[2]).toMatchObject({
			state: "completed",
			isCurrent: true,
			dateLabel: "Feb 4, 2026",
		});
	});

	it("treats featured projects as approved", () => {
		const steps = buildStatusTimelineSteps({
			created_at: "2026-02-01T08:00:00.000Z",
			updated_at: "2026-02-05T14:00:00.000Z",
			status: "featured",
		});

		expect(steps[2]).toMatchObject({
			label: "Approved (Featured)",
			state: "completed",
			isCurrent: true,
			dateLabel: "Feb 5, 2026",
		});
	});

	it("marks Rejected as current with updated_at for rejected projects", () => {
		const steps = buildStatusTimelineSteps({
			created_at: "2026-02-01T08:00:00.000Z",
			updated_at: "2026-02-06T09:00:00.000Z",
			status: "rejected",
		});

		expect(steps.map((s) => s.label)).toEqual([
			"Submitted",
			"In review",
			"Rejected",
		]);
		expect(steps[2]).toMatchObject({
			state: "rejected",
			isCurrent: true,
			dateLabel: "Feb 6, 2026",
		});
	});

	it("marks Delisted as current for delisted projects", () => {
		const steps = buildStatusTimelineSteps({
			created_at: "2026-02-01T08:00:00.000Z",
			updated_at: "2026-02-07T09:00:00.000Z",
			status: "delisted",
		});

		expect(steps[2]).toMatchObject({
			label: "Delisted",
			state: "rejected",
			isCurrent: true,
			dateLabel: "Feb 7, 2026",
		});
	});
});

describe("ProjectStatusTimeline component", () => {
	it("renders all three steps and marks the active step with aria-current", () => {
		const html = renderToStaticMarkup(
			<ProjectStatusTimeline
				created_at="2026-03-10T10:00:00.000Z"
				updated_at="2026-03-10T10:00:00.000Z"
				status="submitted"
			/>,
		);

		expect(html).toContain('aria-label="Project status timeline"');
		expect(html).toContain("Submitted");
		expect(html).toContain("Mar 10, 2026");
		expect(html).toContain("In review");
		expect(html).toContain("Approved / Rejected");
		expect(html).toContain('aria-current="step"');
		expect(html).not.toContain("Rejection reason:");
	});

	it("renders approval date for approved projects", () => {
		const html = renderToStaticMarkup(
			<ProjectStatusTimeline
				created_at="2026-03-10T10:00:00.000Z"
				updated_at="2026-03-12T15:00:00.000Z"
				status="approved"
			/>,
		);

		expect(html).toContain("Mar 10, 2026");
		expect(html).toContain("Mar 12, 2026");
		expect(html).toContain("Approved");
		expect(html).not.toContain("Rejection reason:");
	});

	it("renders the rejection reason when present", () => {
		const html = renderToStaticMarkup(
			<ProjectStatusTimeline
				created_at="2026-03-10T10:00:00.000Z"
				updated_at="2026-03-13T16:00:00.000Z"
				status="rejected"
				rejection_reason="Missing live demo URL and GitHub repository."
			/>,
		);

		expect(html).toContain("Rejected");
		expect(html).toContain("Mar 13, 2026");
		expect(html).toContain("Rejection reason:");
		expect(html).toContain("Missing live demo URL and GitHub repository.");
	});

	it("omits the rejection reason block when rejection_reason is blank", () => {
		const html = renderToStaticMarkup(
			<ProjectStatusTimeline
				created_at="2026-03-10T10:00:00.000Z"
				updated_at="2026-03-13T16:00:00.000Z"
				status="rejected"
				rejection_reason="   "
			/>,
		);

		expect(html).toContain("Rejected");
		expect(html).not.toContain("Rejection reason:");
	});
});
