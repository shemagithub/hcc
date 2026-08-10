import { useEffect, useMemo, useState } from "react";
import { useStaffInfo } from "@/store/staffStore";
import { useControlPanelContext } from "@/hooks/use-control-panel-context";
import projectAssignmentService, { type ProjectAssignment } from "@/api/services/projectAssignmentService";
import {
	canManageProject,
	canCreateTeamMembers,
	getAssignableRolesForCreator,
	isElevatedProjectTeamCreator,
	canViewFullProjectFinance,
	canRequestProjectExpense,
	canCommentOnProjectRisks,
	canCreateProjectDeliverables,
	isFinanceSystemRole,
	isProjectManagerPortalStaff,
	canApproveProjectTasks,
	canApproveProjectDeliverables,
	canCreateProjectTasks,
	canCreateProjectRisks,
	canEvaluateProjectRisks,
	canWorkOnProjectTasks,
	normalizeProjectRole,
} from "@/constants/project-team";

export interface ProjectTeamPermissions {
	role: string | null;
	canManage: boolean;
	canContribute: boolean;
	isViewer: boolean;
	isLoading: boolean;
	isElevated: boolean;
	canCreateTeamMembers: boolean;
	assignableRoles: string[];
	canViewFullFinance: boolean;
	canRequestExpense: boolean;
	canCreateDeliverables: boolean;
	canCommentOnRisks: boolean;
	canCreateTasks: boolean;
	canApproveTasks: boolean;
	canApproveDeliverables: boolean;
	canCreateRisks: boolean;
	canEvaluateRisks: boolean;
	canWorkOnTasks: boolean;
	isPmPortal: boolean;
}

function buildPmPortalPermissions(isLoading: boolean): ProjectTeamPermissions {
	return {
		role: "project_manager",
		canManage: true,
		canContribute: true,
		isViewer: false,
		isLoading,
		isElevated: true,
		canCreateTeamMembers: true,
		assignableRoles: getAssignableRolesForCreator("project_manager", false),
		canViewFullFinance: true,
		canRequestExpense: true,
		canCreateDeliverables: true,
		canCommentOnRisks: true,
		canCreateTasks: true,
		canApproveTasks: true,
		canApproveDeliverables: true,
		canCreateRisks: true,
		canEvaluateRisks: true,
		canWorkOnTasks: true,
		isPmPortal: true,
	};
}

export function useProjectTeamPermissions(projectId?: number | null): ProjectTeamPermissions {
	const staff = useStaffInfo();
	const controlPanel = useControlPanelContext();
	const [assignments, setAssignments] = useState<ProjectAssignment[]>([]);
	const [isLoading, setIsLoading] = useState(Boolean(projectId));

	const isPmPortal = controlPanel === "project-manager" || isProjectManagerPortalStaff(staff);
	const isViewerPortal =
		controlPanel === "viewer" || (staff?.controlPanel || "").toLowerCase().replace(/_/g, "-") === "viewer";

	const buildViewerPermissions = (loading: boolean): ProjectTeamPermissions => ({
		role: "viewer",
		canManage: false,
		canContribute: false,
		isViewer: true,
		isLoading: loading,
		isElevated: false,
		canCreateTeamMembers: false,
		assignableRoles: [],
		canViewFullFinance: false,
		canRequestExpense: false,
		canCreateDeliverables: false,
		canCommentOnRisks: true,
		canCreateTasks: false,
		canApproveTasks: false,
		canApproveDeliverables: false,
		canCreateRisks: false,
		canEvaluateRisks: false,
		canWorkOnTasks: false,
		isPmPortal: false,
	});

	useEffect(() => {
		if (!projectId) {
			setAssignments([]);
			setIsLoading(false);
			return;
		}

		let cancelled = false;

		const loadAssignments = async () => {
			try {
				setIsLoading(true);
				const response = await projectAssignmentService.getProjectAssignments({
					projectId,
					limit: 1000,
				});
				if (!cancelled && response.success && Array.isArray(response.data)) {
					setAssignments(response.data);
				}
			} catch (error) {
				console.error("Error loading project team permissions:", error);
			} finally {
				if (!cancelled) setIsLoading(false);
			}
		};

		loadAssignments();
		return () => {
			cancelled = true;
		};
	}, [projectId]);

	return useMemo(() => {
		if (isPmPortal) {
			return buildPmPortalPermissions(isLoading);
		}

		const systemRole = staff?.role || "";
		const isElevated = isElevatedProjectTeamCreator(systemRole);
		const financeOpts = { systemRole, isElevated };
		const approvalOpts = { isPmPortal, isElevated };

		if (isElevated) {
			return {
				role: "project_manager",
				canManage: true,
				canContribute: true,
				isViewer: false,
				isLoading,
				isElevated: true,
				canCreateTeamMembers: true,
				assignableRoles: getAssignableRolesForCreator(null, true),
				canViewFullFinance:
					canViewFullProjectFinance("project_manager", financeOpts) || isFinanceSystemRole(systemRole),
				canRequestExpense: true,
				canCreateDeliverables: true,
				canCommentOnRisks: true,
				canCreateTasks: true,
				canApproveTasks: true,
				canApproveDeliverables: true,
				canCreateRisks: true,
				canEvaluateRisks: true,
				canWorkOnTasks: true,
				isPmPortal: false,
			};
		}

		const userEmail = staff?.email?.toLowerCase();
		const assignment = assignments.find(
			(item) => item.staffEmail?.toLowerCase() === userEmail && ["active", "pending"].includes(item.status || "active"),
		);
		const role = assignment?.role ? normalizeProjectRole(assignment.role) : null;

		if (!role && !isLoading) {
			if (isViewerPortal) {
				return buildViewerPermissions(false);
			}
			return {
				role: "contributor",
				canManage: false,
				canContribute: true,
				isViewer: false,
				isLoading,
				isElevated: false,
				canCreateTeamMembers: false,
				assignableRoles: [],
				canViewFullFinance: isFinanceSystemRole(systemRole),
				canRequestExpense: canRequestProjectExpense("contributor", { systemRole, isViewer: false }),
				canCreateDeliverables: canCreateProjectDeliverables("contributor"),
				canCommentOnRisks: canCommentOnProjectRisks("contributor"),
				canCreateTasks: false,
				canApproveTasks: false,
				canApproveDeliverables: false,
				canCreateRisks: canCreateProjectRisks("contributor"),
				canEvaluateRisks: false,
				canWorkOnTasks: canWorkOnProjectTasks("contributor"),
				isPmPortal: false,
			};
		}

		const isViewer = role === "viewer" || isViewerPortal;

		if (isViewer) {
			return buildViewerPermissions(isLoading);
		}

		return {
			role,
			canManage: canManageProject(role),
			canContribute: role === "contributor" || canManageProject(role),
			isViewer: false,
			isLoading,
			isElevated: false,
			canCreateTeamMembers: canCreateTeamMembers(role, false),
			assignableRoles: getAssignableRolesForCreator(role, false),
			canViewFullFinance: canViewFullProjectFinance(role, financeOpts),
			canRequestExpense: canRequestProjectExpense(role, { systemRole, isViewer: false, isViewerPortal }),
			canCreateDeliverables: canCreateProjectDeliverables(role, { isViewerPortal }),
			canCommentOnRisks: canCommentOnProjectRisks(role, { isViewerPortal }),
			canCreateTasks: canCreateProjectTasks(role, approvalOpts),
			canApproveTasks: canApproveProjectTasks(role, approvalOpts),
			canApproveDeliverables: canApproveProjectDeliverables(role, approvalOpts),
			canCreateRisks: canCreateProjectRisks(role, {
				isViewerPortal,
				isElevated: false,
				isPmPortal,
			}),
			canEvaluateRisks: canEvaluateProjectRisks(role, {
				isPmPortal,
				isElevated: false,
				systemRole,
			}),
			canWorkOnTasks: canWorkOnProjectTasks(role, {
				isViewerPortal,
				isElevated: false,
			}),
			isPmPortal: false,
		};
	}, [assignments, isLoading, isPmPortal, isViewerPortal, staff?.email, staff?.role, staff?.controlPanel]);
}
