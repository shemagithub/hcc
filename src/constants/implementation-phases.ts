export interface ImplementationPhase {
	value: string;
	label: string;
	shortLabel: string;
	icon: string;
	defaultDescription: string;
}

export const IMPLEMENTATION_PHASES: ImplementationPhase[] = [
	{
		value: "initiation",
		label: "1. Project Initiation",
		shortLabel: "Project Initiation",
		icon: "solar:document-add-bold-duotone",
		defaultDescription: "Confirm scope, team, and mobilization plan from the approved proposal and contract.",
	},
	{
		value: "planning",
		label: "2. Project Planning",
		shortLabel: "Project Planning",
		icon: "solar:calendar-mark-bold-duotone",
		defaultDescription: "Translate proposal methodology and timeline into the execution plan.",
	},
	{
		value: "execution",
		label: "3. Project Execution",
		shortLabel: "Project Execution",
		icon: "solar:rocket-2-bold-duotone",
		defaultDescription: "Deliver the technical scope defined in the won proposal.",
	},
	{
		value: "monitoring",
		label: "4. Monitoring & Control",
		shortLabel: "Monitoring & Control",
		icon: "solar:chart-2-bold-duotone",
		defaultDescription: "Monitor schedule, spend, risks, and quality against contract targets.",
	},
	{
		value: "review",
		label: "5. Client Review & Approval",
		shortLabel: "Client Review & Approval",
		icon: "solar:eye-bold-duotone",
		defaultDescription: "Package outputs for client review and approval.",
	},
	{
		value: "closure",
		label: "6. Project Closure",
		shortLabel: "Project Closure",
		icon: "solar:check-circle-bold-duotone",
		defaultDescription: "Close out deliverables, documentation, and lessons learned.",
	},
];

export const CORE_IMPLEMENTATION_PHASES = IMPLEMENTATION_PHASES.filter((phase) =>
	["initiation", "planning", "execution"].includes(phase.value),
);

export const MILESTONE_STATUS_OPTIONS = [
	{ value: "pending", label: "Not Started" },
	{ value: "in_progress", label: "In Progress" },
	{ value: "completed", label: "Completed" },
	{ value: "delayed", label: "Delayed" },
	{ value: "cancelled", label: "Cancelled" },
] as const;

export function getPhaseByValue(phaseValue: string) {
	return IMPLEMENTATION_PHASES.find((phase) => phase.value === phaseValue);
}

export function taskBelongsToPhase(task: { tags?: string[] | null }, phaseValue: string) {
	if (!phaseValue || phaseValue === "all") return true;
	if (!Array.isArray(task.tags) || task.tags.length === 0) return false;
	return task.tags.some((tag) => String(tag).toLowerCase() === phaseValue.toLowerCase());
}

export function countTasksForPhase(tasks: { tags?: string[] | null }[], phaseValue: string) {
	if (phaseValue === "all") return tasks.length;
	return tasks.filter((task) => taskBelongsToPhase(task, phaseValue)).length;
}

export function getPhaseLabel(phaseValue: string) {
	return getPhaseByValue(phaseValue)?.shortLabel || phaseValue;
}
