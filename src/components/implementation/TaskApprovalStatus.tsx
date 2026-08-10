import { Badge } from "@/ui/badge";
import type { Task } from "@/api/services/taskService";
import { getApprovalStageLabel, getNextApproverLabel, APPROVAL_STAGES } from "@/constants/task-approval";
import { formatProjectRole } from "@/constants/project-team";

interface TaskApprovalStatusProps {
	task: Pick<
		Task,
		| "approvalStatus"
		| "approvalStage"
		| "submitterRole"
		| "submittedAt"
		| "teamLeadApprovedAt"
		| "pmApprovedAt"
		| "superadminApprovedAt"
	>;
	compact?: boolean;
}

export function getApprovalStatusVariant(
	approvalStatus?: string | null,
	approvalStage?: string | null,
): "default" | "secondary" | "destructive" | "outline" {
	if (approvalStatus === "approved" || approvalStage === APPROVAL_STAGES.APPROVED) return "default";
	if (approvalStatus === "pending_approval") return "secondary";
	if (approvalStatus === "rejected") return "destructive";
	return "outline";
}

export function formatApprovalStatus(approvalStatus?: string | null, approvalStage?: string | null): string {
	return getApprovalStageLabel(approvalStage, approvalStatus);
}

export function TaskApprovalStatus({ task, compact = false }: TaskApprovalStatusProps) {
	const label = formatApprovalStatus(task.approvalStatus, task.approvalStage);
	const nextStep = getNextApproverLabel(task.approvalStage, task.approvalStatus);

	if (compact) {
		return (
			<Badge variant={getApprovalStatusVariant(task.approvalStatus, task.approvalStage)} className="text-xs">
				{label}
			</Badge>
		);
	}

	return (
		<div className="space-y-1">
			<Badge variant={getApprovalStatusVariant(task.approvalStatus, task.approvalStage)}>{label}</Badge>
			{task.submitterRole && task.approvalStatus === "pending_approval" ? (
				<p className="text-xs text-muted-foreground">Submitted by {formatProjectRole(task.submitterRole)}</p>
			) : null}
			{nextStep ? <p className="text-xs text-muted-foreground">{nextStep}</p> : null}
			{task.approvalStatus === "approved" ? (
				<p className="text-xs font-medium text-green-700">Task ended — all approvals complete.</p>
			) : null}
		</div>
	);
}
