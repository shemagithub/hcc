import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Progress } from "@/ui/progress";
import { Text } from "@/ui/typography";
import type { Milestone } from "@/api/services/milestoneService";
import type { Task } from "@/api/services/taskService";
import type { Deliverable } from "@/api/services/deliverableService";
import type { Document } from "@/api/services/documentService";
import {
	CORE_IMPLEMENTATION_PHASES,
	IMPLEMENTATION_PHASES,
	countTasksForPhase,
	type ImplementationPhase,
} from "@/constants/implementation-phases";
import { phaseIconClass, phaseSurfaceClass } from "@/utils/status-surfaces";
import { cn } from "@/utils";

interface PhaseDisplay {
	isCompleted: boolean;
	isActive: boolean;
	isDelayed: boolean;
	label: string;
}

interface ImplementationTimelineSectionProps {
	milestones: Milestone[];
	tasks: Task[];
	deliverables: Deliverable[];
	documents: Document[];
	projectId: number;
	canManage: boolean;
	formatDate: (value?: string) => string;
	getMilestoneForPhase: (phaseValue: string) => Milestone | undefined;
	getPhaseDisplay: (phaseValue: string) => PhaseDisplay;
	onAdvancePhase: () => void;
	onEditMilestone: (milestone: Milestone) => void;
	onCreateMilestone: (phase: ImplementationPhase) => void;
	onDeleteMilestone: (milestone: Milestone, label: string) => void;
	onSetPhaseActive: (milestone: Milestone) => void;
	onMarkPhaseComplete: (milestone: Milestone) => void;
	onOpenTasks: (phase?: string) => void;
	onOpenDeliverables: () => void;
	onOpenTimeline: () => void;
	onOpenDocuments: () => void;
	onOpenTaskManagement: () => void;
	onInitializeWorkflow?: () => void;
	isInitializingWorkflow?: boolean;
}

export default function ImplementationTimelineSection({
	milestones,
	tasks,
	deliverables,
	documents,
	projectId,
	canManage,
	formatDate,
	getMilestoneForPhase,
	getPhaseDisplay,
	onAdvancePhase,
	onEditMilestone,
	onCreateMilestone,
	onDeleteMilestone,
	onSetPhaseActive,
	onMarkPhaseComplete,
	onOpenTasks,
	onOpenDeliverables,
	onOpenTimeline,
	onOpenDocuments,
	onOpenTaskManagement,
	onInitializeWorkflow,
	isInitializingWorkflow = false,
}: ImplementationTimelineSectionProps) {
	const needsWorkflowSetup = milestones.length === 0;
	const managementTools = [
		{
			title: "Project Timeline",
			description: "Gantt view & schedule",
			icon: "solar:calendar-bold-duotone",
			count: milestones.length,
			onClick: onOpenTimeline,
		},
		{
			title: "Task Management",
			description: `${tasks.length} project tasks`,
			icon: "solar:checklist-bold-duotone",
			count: tasks.length,
			onClick: onOpenTaskManagement,
		},
		{
			title: "Documents",
			description: `${documents.length} files`,
			icon: "solar:document-bold-duotone",
			count: documents.length,
			onClick: onOpenDocuments,
		},
		{
			title: "Deliverables",
			description: `${deliverables.length} submissions`,
			icon: "solar:folder-with-files-bold-duotone",
			count: deliverables.length,
			onClick: onOpenDeliverables,
		},
	];

	const renderPhaseActions = (phase: ImplementationPhase, milestone?: Milestone) => {
		const phaseTaskCount = countTasksForPhase(tasks, phase.value);

		return (
			<div className="flex flex-wrap gap-2 mt-3 pt-3 border-t">
				<Button variant="secondary" size="sm" onClick={() => onOpenTasks(phase.value)}>
					<Icon icon="solar:checklist-minimalistic-bold-duotone" size={14} className="mr-1" />
					Tasks ({phaseTaskCount})
				</Button>
				<Button variant="secondary" size="sm" onClick={onOpenDocuments}>
					<Icon icon="solar:document-bold-duotone" size={14} className="mr-1" />
					Documents
				</Button>
				<Button variant="secondary" size="sm" onClick={onOpenDeliverables}>
					<Icon icon="solar:folder-with-files-bold-duotone" size={14} className="mr-1" />
					Deliverables
				</Button>
				<Button variant="secondary" size="sm" onClick={onOpenTimeline}>
					<Icon icon="solar:calendar-bold-duotone" size={14} className="mr-1" />
					Timeline
				</Button>
				{canManage && milestone && (
					<Button variant="outline" size="sm" onClick={() => onEditMilestone(milestone)}>
						<Icon icon="solar:pen-bold-duotone" size={14} className="mr-1" />
						Edit Phase
					</Button>
				)}
			</div>
		);
	};

	const renderPhaseAdminActions = (phase: ImplementationPhase, milestone?: Milestone, isActive?: boolean) => {
		if (!canManage) return null;

		return (
			<div className="flex flex-col gap-1 shrink-0">
				{milestone ? (
					<>
						{!isActive && milestone.status !== "completed" && (
							<Button variant="outline" size="sm" onClick={() => onSetPhaseActive(milestone)}>
								Set Active
							</Button>
						)}
						{milestone.status !== "completed" && (
							<Button variant="outline" size="sm" onClick={() => onMarkPhaseComplete(milestone)}>
								Complete
							</Button>
						)}
						<Button variant="outline" size="sm" onClick={() => onDeleteMilestone(milestone, phase.shortLabel)}>
							<Icon icon="solar:trash-bin-trash-bold-duotone" size={14} className="mr-1 text-destructive" />
							Delete
						</Button>
					</>
				) : (
					<Button variant="outline" size="sm" onClick={() => onCreateMilestone(phase)}>
						<Icon icon="solar:add-circle-bold-duotone" size={14} className="mr-1" />
						Create
					</Button>
				)}
			</div>
		);
	};

	return (
		<Card>
			<CardHeader>
				<div className="flex items-start justify-between gap-4">
					<div>
						<CardTitle>Implementation Timeline</CardTitle>
						<CardDescription>
							Manage phases and jump to timelines, tasks, documents, and deliverables for project #{projectId}
						</CardDescription>
					</div>
					{canManage && (
						<Button size="sm" onClick={onAdvancePhase}>
							<Icon icon="solar:arrow-right-bold-duotone" size={16} className="mr-2" />
							Advance to Next Phase
						</Button>
					)}
				</div>
			</CardHeader>
			<CardContent className="space-y-6">
				{needsWorkflowSetup && (
					<div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div>
								<Text className="font-semibold">Implementation workflow not initialized</Text>
								<Text variant="body2" className="text-muted-foreground mt-1">
									Set up all six phases with milestones and starter tasks — initiation and planning completed, execution
									in progress.
								</Text>
							</div>
							{canManage && onInitializeWorkflow && (
								<Button onClick={onInitializeWorkflow} disabled={isInitializingWorkflow}>
									<Icon icon="solar:play-bold-duotone" size={16} className="mr-2" />
									{isInitializingWorkflow ? "Initializing..." : "Initialize Workflow"}
								</Button>
							)}
						</div>
					</div>
				)}

				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
					{managementTools.map((tool) => (
						<button
							key={tool.title}
							type="button"
							onClick={tool.onClick}
							className="flex items-start gap-3 rounded-lg border p-4 text-left transition-colors hover:bg-muted/50 hover:border-primary/40"
						>
							<div className="rounded-md bg-primary/15 p-2">
								<Icon icon={tool.icon} size={22} className="text-primary" />
							</div>
							<div className="min-w-0 flex-1">
								<Text className="font-semibold text-sm">{tool.title}</Text>
								<Text variant="body2" className="text-muted-foreground">
									{tool.description}
								</Text>
							</div>
							<Badge variant="secondary">{tool.count}</Badge>
						</button>
					))}
				</div>

				<div className="space-y-4">
					<Text className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Core phases</Text>
					{CORE_IMPLEMENTATION_PHASES.map((phase) => {
						const milestone = getMilestoneForPhase(phase.value);
						const { isActive, isCompleted, isDelayed, label } = getPhaseDisplay(phase.value);
						return (
							<div
								key={phase.value}
								className={cn("p-4 rounded-lg border-2", phaseSurfaceClass({ isActive, isCompleted, isDelayed }))}
							>
								<div className="flex items-start gap-3">
									<Icon
										icon={isCompleted ? "solar:check-circle-bold-duotone" : phase.icon}
										size={24}
										className={phaseIconClass({ isActive, isCompleted, isDelayed })}
									/>
									<div className="flex-1 min-w-0">
										<div className="flex items-center gap-2 flex-wrap mb-1">
											<Text className="font-semibold">{phase.label}</Text>
											{isCompleted && <Badge variant="default">✓ Done</Badge>}
											{isActive && <Badge variant="default">Active</Badge>}
											{isDelayed && <Badge variant="destructive">Delayed</Badge>}
										</div>
										<Text variant="body2" className="text-muted-foreground">
											{label}
										</Text>
										{milestone ? (
											<div className="mt-3 space-y-2">
												{milestone.description && <Text variant="body2">{milestone.description}</Text>}
												<div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
													<div>
														<Text variant="body2" className="text-muted-foreground">
															Target
														</Text>
														<Text className="font-medium">{formatDate(milestone.targetDate)}</Text>
													</div>
													<div>
														<Text variant="body2" className="text-muted-foreground">
															Actual
														</Text>
														<Text className="font-medium">{formatDate(milestone.actualDate)}</Text>
													</div>
													<div>
														<Text variant="body2" className="text-muted-foreground">
															Progress
														</Text>
														<Text className="font-medium">{milestone.progress ?? 0}%</Text>
													</div>
												</div>
												<Progress value={milestone.progress ?? 0} className="h-2" />
												{milestone.notes && (
													<Text variant="body2" className="text-muted-foreground italic">
														Notes: {milestone.notes}
													</Text>
												)}
											</div>
										) : (
											<Text variant="body2" className="text-muted-foreground mt-2">
												No milestone record yet. Create one to track dates, progress, and notes.
											</Text>
										)}
										{renderPhaseActions(phase, milestone)}
									</div>
									{renderPhaseAdminActions(phase, milestone, isActive)}
								</div>
							</div>
						);
					})}
				</div>

				<div className="space-y-3">
					<Text className="font-semibold text-sm text-muted-foreground uppercase tracking-wide">Additional phases</Text>
					{IMPLEMENTATION_PHASES.filter(
						(phase) => !CORE_IMPLEMENTATION_PHASES.some((core) => core.value === phase.value),
					).map((phase) => {
						const milestone = getMilestoneForPhase(phase.value);
						const { isActive, isCompleted, isDelayed, label } = getPhaseDisplay(phase.value);
						return (
							<div
								key={phase.value}
								className={cn("p-4 rounded-lg border", phaseSurfaceClass({ isActive, isCompleted, isDelayed }))}
							>
								<div className="flex items-start gap-3">
									<Icon
										icon={isCompleted ? "solar:check-circle-bold-duotone" : phase.icon}
										size={20}
										className={phaseIconClass({ isActive, isCompleted, isDelayed })}
									/>
									<div className="flex-1 min-w-0">
										<div className="flex items-center gap-2 flex-wrap">
											<Text className="font-medium">{phase.label}</Text>
											<Text variant="body2" className="text-muted-foreground">
												{label}
											</Text>
										</div>
										{milestone && (
											<Text variant="body2" className="text-muted-foreground mt-1">
												Target {formatDate(milestone.targetDate)} · {milestone.progress ?? 0}% complete
											</Text>
										)}
										{renderPhaseActions(phase, milestone)}
									</div>
									{renderPhaseAdminActions(phase, milestone, isActive)}
								</div>
							</div>
						);
					})}
				</div>
			</CardContent>
		</Card>
	);
}
