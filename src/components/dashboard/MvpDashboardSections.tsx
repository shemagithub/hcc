import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Progress } from "@/ui/progress";
import { cn } from "@/utils";
import { iconWellFromSolid } from "@/utils/status-surfaces";

export type HealthLevel = "Excellent" | "Good" | "Fair" | "Poor" | "Critical";

export interface HealthFactor {
	label: string;
	value: number;
	icon?: string;
}

export interface ActionRequiredItem {
	id: string;
	title: string;
	description: string;
	count?: number;
	severity: "urgent" | "warning" | "info" | "success";
	onClick?: () => void;
}

export interface MvpQuickAction {
	title: string;
	description?: string;
	icon: string;
	color?: string;
	onClick: () => void;
}

function healthColor(level?: string, score?: number) {
	const normalized = level?.toLowerCase();
	if (normalized === "excellent" || (score ?? 0) >= 80) return "text-emerald-600 dark:text-emerald-400";
	if (normalized === "good" || (score ?? 0) >= 60) return "text-blue-600 dark:text-blue-400";
	if (normalized === "fair" || (score ?? 0) >= 40) return "text-amber-600 dark:text-amber-400";
	return "text-red-600 dark:text-red-400";
}

function severityStyles(severity: ActionRequiredItem["severity"]) {
	switch (severity) {
		case "urgent":
			return "border-red-500/40 bg-red-500/10 hover:border-red-500/60";
		case "warning":
			return "border-amber-500/40 bg-amber-500/10 hover:border-amber-500/60";
		case "success":
			return "border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-500/60";
		default:
			return "border-blue-500/40 bg-blue-500/10 hover:border-blue-500/60";
	}
}

function severityDot(severity: ActionRequiredItem["severity"]) {
	switch (severity) {
		case "urgent":
			return "bg-red-500";
		case "warning":
			return "bg-amber-500";
		case "success":
			return "bg-emerald-500";
		default:
			return "bg-blue-500";
	}
}

interface SystemHealthHeroProps {
	title?: string;
	subtitle?: string;
	score: number;
	level: string;
	factors?: HealthFactor[];
	children?: React.ReactNode;
}

export function SystemHealthHero({
	title = "System Health",
	subtitle = "Live operational score across projects, people, and delivery",
	score,
	level,
	factors = [],
	children,
}: SystemHealthHeroProps) {
	return (
		<Card className="border-2 shadow-sm">
			<CardContent className="p-6">
				<div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
					<div className="flex items-start gap-4">
						<div className="rounded-2xl bg-primary/10 p-4">
							<Icon icon="solar:heart-pulse-bold-duotone" className={cn("h-10 w-10", healthColor(level, score))} />
						</div>
						<div className="space-y-2">
							<div className="flex flex-wrap items-center gap-2">
								<h2 className="text-2xl font-bold tracking-tight">{title}</h2>
								<Badge variant="outline" className={cn("text-sm font-semibold", healthColor(level, score))}>
									{level}
								</Badge>
							</div>
							<p className="max-w-2xl text-sm text-muted-foreground">{subtitle}</p>
							<div className="flex items-end gap-2">
								<span className={cn("text-4xl font-bold leading-none", healthColor(level, score))}>{score}%</span>
								<span className="pb-1 text-sm text-muted-foreground">health score</span>
							</div>
						</div>
					</div>

					<div className="w-full space-y-3 lg:max-w-md">
						<Progress value={score} className="h-3" />
						{factors.length > 0 && (
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
								{factors.map((factor) => (
									<div key={factor.label} className="rounded-lg border bg-background px-3 py-2">
										<p className="text-xs text-muted-foreground">{factor.label}</p>
										<p className="text-sm font-semibold">{Math.round(factor.value)}%</p>
									</div>
								))}
							</div>
						)}
						{children}
					</div>
				</div>
			</CardContent>
		</Card>
	);
}

interface ActionRequiredPanelProps {
	title?: string;
	items: ActionRequiredItem[];
	emptyMessage?: string;
}

export function ActionRequiredPanel({
	title = "Needs Attention Now",
	items,
	emptyMessage = "All clear — no urgent items right now.",
}: ActionRequiredPanelProps) {
	return (
		<Card className="h-full">
			<CardHeader className="pb-3">
				<CardTitle className="flex items-center gap-2 text-lg">
					<Icon icon="solar:bell-bing-bold-duotone" className="h-5 w-5 text-amber-600" />
					{title}
					{items.length > 0 && (
						<Badge variant="destructive" className="ml-1">
							{items.length}
						</Badge>
					)}
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-2">
				{items.length === 0 ? (
					<div className={cn("rounded-lg border p-4", severityStyles("success"))}>
						<div className="flex items-start gap-3">
							<div className={cn("mt-1.5 h-2 w-2 rounded-full", severityDot("success"))} />
							<div>
								<p className="font-medium text-sm">All clear</p>
								<p className="text-sm text-muted-foreground">{emptyMessage}</p>
							</div>
						</div>
					</div>
				) : (
					items.map((item) => (
						<button
							key={item.id}
							type="button"
							className={cn(
								"w-full rounded-lg border p-3 text-left transition-colors",
								severityStyles(item.severity),
								item.onClick ? "cursor-pointer" : "cursor-default",
							)}
							onClick={item.onClick}
						>
							<div className="flex items-start gap-3">
								<div className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", severityDot(item.severity))} />
								<div className="min-w-0 flex-1">
									<div className="flex items-center justify-between gap-2">
										<p className="font-semibold text-sm">{item.title}</p>
										{item.count != null && item.count > 0 && (
											<Badge variant={item.severity === "urgent" ? "destructive" : "secondary"}>{item.count}</Badge>
										)}
									</div>
									<p className="text-sm text-muted-foreground">{item.description}</p>
								</div>
								{item.onClick && (
									<Icon
										icon="solar:arrow-right-bold-duotone"
										className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
									/>
								)}
							</div>
						</button>
					))
				)}
			</CardContent>
		</Card>
	);
}

interface MvpQuickActionsProps {
	title?: string;
	actions: MvpQuickAction[];
	columns?: 2 | 3 | 4 | 5;
}

export function MvpQuickActions({ title = "Quick Actions", actions, columns = 3 }: MvpQuickActionsProps) {
	const gridClass =
		columns === 5
			? "md:grid-cols-2 xl:grid-cols-5"
			: columns === 4
				? "md:grid-cols-2 xl:grid-cols-4"
				: columns === 2
					? "md:grid-cols-2"
					: "md:grid-cols-2 xl:grid-cols-3";

	return (
		<Card className="h-full">
			<CardHeader className="pb-3">
				<CardTitle className="flex items-center gap-2 text-lg">
					<Icon icon="solar:rocket-bold-duotone" className="h-5 w-5" />
					{title}
				</CardTitle>
			</CardHeader>
			<CardContent>
				<div className={cn("grid gap-3", gridClass)}>
					{actions.map((action) => (
						<button
							key={action.title}
							type="button"
							className="flex items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-muted/50"
							onClick={action.onClick}
						>
							<div className={cn("rounded-lg p-2", iconWellFromSolid(action.color))}>
								<Icon icon={action.icon} className="h-5 w-5" />
							</div>
							<div className="min-w-0">
								<p className="font-semibold text-sm">{action.title}</p>
								{action.description && <p className="truncate text-xs text-muted-foreground">{action.description}</p>}
							</div>
						</button>
					))}
				</div>
			</CardContent>
		</Card>
	);
}

interface MvpKpiCardProps {
	label: string;
	value: string | number;
	subtitle?: string;
	icon: string;
	iconClassName?: string;
	valueClassName?: string;
	onClick?: () => void;
	highlight?: boolean;
}

export function MvpKpiCard({
	label,
	value,
	subtitle,
	icon,
	iconClassName = "text-muted-foreground",
	valueClassName,
	onClick,
	highlight,
}: MvpKpiCardProps) {
	return (
		<Card
			className={cn(
				onClick && "cursor-pointer transition-colors hover:border-primary/40",
				highlight && "border-amber-500/40 bg-amber-500/10",
			)}
			onClick={onClick}
		>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="text-sm font-medium">{label}</CardTitle>
				<Icon icon={icon} className={cn("h-4 w-4", iconClassName)} />
			</CardHeader>
			<CardContent>
				<div className={cn("text-2xl font-bold", valueClassName)}>{value}</div>
				{subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
			</CardContent>
		</Card>
	);
}

interface MvpSectionHeaderProps {
	title: string;
	description?: string;
}

export function MvpSectionHeader({ title, description }: MvpSectionHeaderProps) {
	return (
		<div className="space-y-1">
			<h2 className="text-lg font-semibold tracking-tight">{title}</h2>
			{description && <p className="text-sm text-muted-foreground">{description}</p>}
		</div>
	);
}
