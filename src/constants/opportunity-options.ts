export const OPPORTUNITY_DECISIONS = [
	{ value: "submitted", label: "Submitted" },
	{ value: "under_preparation", label: "Under Preparation" },
	{ value: "internal_review", label: "Internal Review" },
	{ value: "overdue", label: "Overdue" },
	{ value: "failed", label: "Failed" },
] as const;

export const OPPORTUNITY_URGENCY_LEVELS = [
	{ value: "not_urgent", label: "Not Urgent" },
	{ value: "urgent", label: "Urgent" },
	{ value: "very_urgent", label: "Very Urgent" },
	{ value: "past_due", label: "Past Due" },
] as const;

export type OpportunityDecision = (typeof OPPORTUNITY_DECISIONS)[number]["value"];
export type OpportunityUrgency = (typeof OPPORTUNITY_URGENCY_LEVELS)[number]["value"];

const LEGACY_DECISION_LABELS: Record<string, string> = {
	pending: "Submitted",
	approved: "Internal Review",
	rejected: "Failed",
	under_review: "Internal Review",
	cancelled: "Failed",
};

const LEGACY_URGENCY_LABELS: Record<string, string> = {
	low: "Not Urgent",
	medium: "Not Urgent",
	high: "Urgent",
	critical: "Very Urgent",
};

export const decisionBadgeVariants: Record<
	string,
	"default" | "secondary" | "destructive" | "outline" | "warning" | "success"
> = {
	submitted: "secondary",
	under_preparation: "default",
	internal_review: "warning",
	overdue: "destructive",
	failed: "destructive",
	pending: "secondary",
	approved: "success",
	rejected: "destructive",
	under_review: "warning",
	cancelled: "outline",
};

export const urgencyBadgeVariants: Record<
	string,
	"default" | "secondary" | "destructive" | "outline" | "warning" | "success"
> = {
	not_urgent: "secondary",
	urgent: "warning",
	very_urgent: "destructive",
	past_due: "destructive",
	low: "secondary",
	medium: "default",
	high: "warning",
	critical: "destructive",
};

export function getDecisionLabel(value?: string | null) {
	if (!value) return "-";
	const match = OPPORTUNITY_DECISIONS.find((item) => item.value === value);
	if (match) return match.label;
	if (LEGACY_DECISION_LABELS[value]) return LEGACY_DECISION_LABELS[value];
	return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getUrgencyLabel(value?: string | null) {
	if (!value) return "-";
	const match = OPPORTUNITY_URGENCY_LEVELS.find((item) => item.value === value);
	if (match) return match.label;
	if (LEGACY_URGENCY_LABELS[value]) return LEGACY_URGENCY_LABELS[value];
	return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

export function getDecisionBadgeVariant(value?: string | null) {
	return decisionBadgeVariants[value || ""] || "outline";
}

export function getUrgencyBadgeVariant(value?: string | null) {
	return urgencyBadgeVariants[value || ""] || "outline";
}
