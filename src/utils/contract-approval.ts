export type ContractApprovalStep = "none" | "project_manager" | "finance" | "director" | "completed";
export type ContractApprovalStatus = "draft" | "in_review" | "approved" | "rejected";
export type ContractLaneStatus = "draft" | "submitted" | "approved" | "rejected";

export interface ContractPermissions {
	canView: boolean;
	canEdit: boolean;
	canApprove: boolean;
	canSubmit: boolean;
	canApproveAll?: boolean;
	isSuperAdmin?: boolean;
	currentStep?: ContractApprovalStep;
}

function normalizeRole(role?: string) {
	return String(role || "")
		.toLowerCase()
		.replace(/[\s-]+/g, "_");
}

export function isSuperAdminUser(role?: string, position?: string) {
	const normalizedRole = normalizeRole(role);
	const normalizedPosition = normalizeRole(position);

	if (normalizedRole === "superadmin" || normalizedRole === "super_admin") return true;

	return (
		normalizedRole.includes("superadmin") ||
		normalizedRole.includes("super_admin") ||
		normalizedPosition.includes("system_administrator")
	);
}

export function isAdminUser(role?: string, position?: string) {
	const normalizedRole = normalizeRole(role);
	if (["superadmin", "super_admin", "admin", "administrator"].includes(normalizedRole)) {
		return true;
	}
	return isSuperAdminUser(role, position) || normalizedRole.includes("administrator");
}

export function getStepLabel(step?: ContractApprovalStep | string) {
	switch (step) {
		case "project_manager":
			return "Project Manager";
		case "finance":
			return "Finance";
		case "director":
			return "Director / Executive";
		case "completed":
			return "Completed";
		default:
			return "Not started";
	}
}

export function getApprovalStatusLabel(status?: ContractApprovalStatus | string) {
	switch (status) {
		case "in_review":
			return "In Review";
		case "approved":
			return "Approved";
		case "rejected":
			return "Rejected";
		default:
			return "Draft";
	}
}

export function getLaneStatusLabel(status?: ContractLaneStatus | string) {
	if (!status) return "Draft";
	return status.charAt(0).toUpperCase() + status.slice(1);
}

export function canUserApproveStep(
	role?: string,
	controlPanel?: string,
	step?: ContractApprovalStep | string,
	position?: string,
) {
	const normalizedRole = normalizeRole(role);
	const panel = String(controlPanel || "")
		.toLowerCase()
		.replace(/[\s-]+/g, "_");

	if (isAdminUser(role, position)) return true;

	switch (step) {
		case "project_manager":
			return (
				["project_manager", "team_lead", "operations_manager", "department_director"].includes(normalizedRole) ||
				["project_manager", "department_director"].includes(panel)
			);
		case "finance":
			return (
				["finance", "finance_analyst"].includes(normalizedRole) ||
				["finance", "finance_department", "finance_project"].includes(panel)
			);
		case "director":
			return (
				["department_director", "operations_manager", "administrator"].includes(normalizedRole) ||
				["department_director", "finance_department"].includes(panel)
			);
		default:
			return false;
	}
}

export const APPROVAL_STEPS: Array<{
	key: ContractApprovalStep;
	label: string;
	statusKey: "projectManagerStatus" | "financeStatus" | "directorStatus";
	actorKey: "projectManagerByName" | "financeByName" | "directorByName";
	dateKey: "projectManagerAt" | "financeAt" | "directorAt";
}> = [
	{
		key: "project_manager",
		label: "Project Manager",
		statusKey: "projectManagerStatus",
		actorKey: "projectManagerByName",
		dateKey: "projectManagerAt",
	},
	{
		key: "finance",
		label: "Finance",
		statusKey: "financeStatus",
		actorKey: "financeByName",
		dateKey: "financeAt",
	},
	{
		key: "director",
		label: "Director / Executive",
		statusKey: "directorStatus",
		actorKey: "directorByName",
		dateKey: "directorAt",
	},
];
