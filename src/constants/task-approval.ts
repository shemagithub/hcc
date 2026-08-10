import type { Task } from "@/api/services/taskService";

export const APPROVAL_STAGES = {
	NONE: "none",
	PENDING_TEAM_LEAD: "pending_team_lead",
	PENDING_PROJECT_MANAGER: "pending_project_manager",
	PENDING_SUPERADMIN: "pending_superadmin",
	APPROVED: "approved",
} as const;

export type TaskApprovalStage = (typeof APPROVAL_STAGES)[keyof typeof APPROVAL_STAGES];

export function isSuperAdminRole(systemRole?: string | null) {
	return (systemRole || "").toLowerCase().trim().replace(/\s+/g, "") === "superadmin";
}

export function getApprovalStageLabel(stage?: string | null, approvalStatus?: string | null): string {
	if (approvalStatus === "approved") return "Approved / Task ended";
	if (approvalStatus === "rejected") return "Rejected — rework required";
	if (approvalStatus === "not_required" || !stage || stage === APPROVAL_STAGES.NONE) {
		return "Awaiting work";
	}
	switch (stage) {
		case APPROVAL_STAGES.PENDING_TEAM_LEAD:
			return "Awaiting Team Lead";
		case APPROVAL_STAGES.PENDING_PROJECT_MANAGER:
			return "Awaiting Project Manager";
		case APPROVAL_STAGES.PENDING_SUPERADMIN:
			return "Awaiting SuperAdmin";
		case APPROVAL_STAGES.APPROVED:
			return "Approved / Task ended";
		default:
			return approvalStatus === "pending_approval" ? "Pending approval" : "Awaiting work";
	}
}

export function getNextApproverLabel(stage?: string | null, approvalStatus?: string | null): string | null {
	if (approvalStatus !== "pending_approval") return null;
	switch (stage) {
		case APPROVAL_STAGES.PENDING_TEAM_LEAD:
			return "Team Lead must review and approve the submitted work.";
		case APPROVAL_STAGES.PENDING_PROJECT_MANAGER:
			return "Project Manager must review, then SuperAdmin will give final approval.";
		case APPROVAL_STAGES.PENDING_SUPERADMIN:
			return "SuperAdmin must give final approval to end this task.";
		default:
			return "Waiting for the next approver in the chain.";
	}
}

export function getReviewStepDescription(stage?: string | null): string {
	switch (stage) {
		case APPROVAL_STAGES.PENDING_TEAM_LEAD:
			return "You are reviewing as Team Lead. Approve to complete the task, or reject to send it back for rework.";
		case APPROVAL_STAGES.PENDING_PROJECT_MANAGER:
			return "You are reviewing as Project Manager. Approve to forward to SuperAdmin for final sign-off.";
		case APPROVAL_STAGES.PENDING_SUPERADMIN:
			return "You are reviewing as SuperAdmin. Approve to fully end this task.";
		default:
			return "Approve to confirm completion or reject to send back for rework.";
	}
}

export function canReviewTaskAtStage(
	task: Pick<Task, "approvalStatus" | "approvalStage">,
	context: {
		projectRole?: string | null;
		isPmPortal?: boolean;
		systemRole?: string | null;
	},
): boolean {
	if (task.approvalStatus !== "pending_approval") return false;

	const stage = task.approvalStage || APPROVAL_STAGES.NONE;
	const { projectRole, isPmPortal, systemRole } = context;
	const isSuperAdmin = isSuperAdminRole(systemRole);

	switch (stage) {
		case APPROVAL_STAGES.PENDING_TEAM_LEAD:
			return projectRole === "team_lead" || projectRole === "project_manager" || Boolean(isPmPortal) || isSuperAdmin;
		case APPROVAL_STAGES.PENDING_PROJECT_MANAGER:
			return projectRole === "project_manager" || Boolean(isPmPortal) || isSuperAdmin;
		case APPROVAL_STAGES.PENDING_SUPERADMIN:
			return isSuperAdmin;
		default:
			return isSuperAdmin || projectRole === "project_manager" || Boolean(isPmPortal);
	}
}

export function getSubmissionSuccessMessage(stage?: string | null): string {
	switch (stage) {
		case APPROVAL_STAGES.PENDING_TEAM_LEAD:
			return "Work submitted. Waiting for Team Lead approval.";
		case APPROVAL_STAGES.PENDING_PROJECT_MANAGER:
			return "Work submitted. Waiting for Project Manager approval, then SuperAdmin.";
		case APPROVAL_STAGES.PENDING_SUPERADMIN:
			return "Work submitted. Waiting for SuperAdmin final approval.";
		default:
			return "Work submitted for approval.";
	}
}
