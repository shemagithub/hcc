/** Shared status / callout surfaces that stay readable in light and dark mode. */

export const phaseSurface = {
	active: "border-primary bg-primary/10",
	completed: "border-emerald-500/70 bg-emerald-500/10",
	delayed: "border-orange-500/70 bg-orange-500/10",
	idle: "border-border bg-muted/50",
} as const;

export const phaseIcon = {
	active: "text-primary",
	completed: "text-emerald-600 dark:text-emerald-400",
	delayed: "text-orange-600 dark:text-orange-400",
	idle: "text-muted-foreground",
} as const;

export function phaseSurfaceClass({
	isActive,
	isCompleted,
	isDelayed,
}: {
	isActive?: boolean;
	isCompleted?: boolean;
	isDelayed?: boolean;
}) {
	if (isActive) return phaseSurface.active;
	if (isCompleted) return phaseSurface.completed;
	if (isDelayed) return phaseSurface.delayed;
	return phaseSurface.idle;
}

export function phaseIconClass({
	isActive,
	isCompleted,
	isDelayed,
}: {
	isActive?: boolean;
	isCompleted?: boolean;
	isDelayed?: boolean;
}) {
	if (isActive) return phaseIcon.active;
	if (isCompleted) return phaseIcon.completed;
	if (isDelayed) return phaseIcon.delayed;
	return phaseIcon.idle;
}

export const softCallout = {
	info: "border-blue-500/30 bg-blue-500/10",
	success: "border-emerald-500/30 bg-emerald-500/10",
	warning: "border-amber-500/30 bg-amber-500/10",
	danger: "border-red-500/30 bg-red-500/10",
} as const;

export const prioritySurface = {
	critical: "border-red-500/40 bg-red-500/10",
	high: "border-red-500/40 bg-red-500/10",
	urgent: "border-red-500/40 bg-red-500/10",
	medium: "border-amber-500/40 bg-amber-500/10",
	low: "border-blue-500/40 bg-blue-500/10",
} as const;

export function prioritySurfaceClass(priority?: string) {
	const key = String(priority || "").toLowerCase();
	if (key === "critical" || key === "high" || key === "urgent") return prioritySurface.critical;
	if (key === "medium") return prioritySurface.medium;
	return prioritySurface.low;
}

/** Map solid quick-action colors to tinted icon wells readable in dark mode. */
export function iconWellFromSolid(color?: string) {
	switch (color) {
		case "bg-blue-500":
			return "bg-blue-500/15 text-blue-600 dark:text-blue-400";
		case "bg-indigo-500":
			return "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400";
		case "bg-emerald-500":
		case "bg-green-500":
			return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400";
		case "bg-violet-500":
		case "bg-purple-500":
			return "bg-violet-500/15 text-violet-600 dark:text-violet-400";
		case "bg-amber-500":
		case "bg-yellow-500":
			return "bg-amber-500/15 text-amber-600 dark:text-amber-400";
		case "bg-cyan-500":
		case "bg-sky-500":
			return "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400";
		case "bg-red-500":
		case "bg-rose-500":
			return "bg-red-500/15 text-red-600 dark:text-red-400";
		case "bg-orange-500":
			return "bg-orange-500/15 text-orange-600 dark:text-orange-400";
		default:
			return "bg-primary/15 text-primary";
	}
}
