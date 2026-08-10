export type EOIGoDecision = "pending" | "go" | "not_go";

export const EOI_GO_DECISION_OPTIONS: { value: EOIGoDecision; label: string }[] = [
	{ value: "pending", label: "Pending" },
	{ value: "go", label: "Go" },
	{ value: "not_go", label: "Not Go" },
];

export function getEOIGoDecisionLabel(value?: string | null) {
	return EOI_GO_DECISION_OPTIONS.find((option) => option.value === value)?.label || "Pending";
}

export function getEOIGoDecisionBadgeVariant(value?: string | null): "secondary" | "default" | "destructive" {
	if (value === "go") return "default";
	if (value === "not_go") return "destructive";
	return "secondary";
}
