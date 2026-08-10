import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, useLocation, useSearchParams } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Label } from "@/ui/label";
import { Progress } from "@/ui/progress";
import { Textarea } from "@/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text } from "@/ui/typography";
import { ScrollArea } from "@/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { toast } from "sonner";
import projectService, { type Project } from "@/api/services/projectService";
import taskService, { type Task } from "@/api/services/taskService";
import deliverableService, { type Deliverable } from "@/api/services/deliverableService";
import expenseService from "@/api/services/expenseService";
import workReportService, { type WorkReport } from "@/api/services/workReportService";
import projectReportService, { type ImplementationReport } from "@/api/services/projectReportService";
import fieldReportService from "@/api/services/fieldReportService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";
import { useControlPanelContext, getCollaborationPath } from "@/hooks/use-control-panel-context";
import { useImplementationBasePath } from "@/hooks/use-implementation-base-path";
import { usePortalBasePath, isProjectTeamPortal, isViewerPortal, portalPath } from "@/hooks/use-portal-base-path";
import { getRoleCapabilities } from "@/constants/project-team";
import { useStaffInfo } from "@/store/staffStore";
import implementationService from "@/api/services/implementationService";
import { useProjectTeamPermissions } from "@/hooks/use-project-team-permissions";
import CreateProjectTeamMemberDialog, {
	type CreatedProjectTeamMember,
} from "@/components/project-team/CreateProjectTeamMemberDialog";
import AssignProjectTeamMembersDialog, {
	type TeamMemberAssignment,
} from "@/components/project-team/AssignProjectTeamMembersDialog";
import projectAssignmentService, { type ProjectAssignment } from "@/api/services/projectAssignmentService";
import projectTeamService, { type ProjectTeamResourceMember } from "@/api/services/projectTeamService";
import {
	formatProjectRole,
	canManageProject,
	getAssignableRolesForCreator,
	isProjectManagerPortalStaff,
	isTaskAssignee,
} from "@/constants/project-team";
import { resolveProjectDbId, resolveProjectRouteId } from "@/utils/project-utils";
import riskService from "@/api/services/riskService";
import EditRiskIssueDialog, { type RiskIssueListItem } from "@/components/implementation/EditRiskIssueDialog";
import RiskIssueComments from "@/components/implementation/RiskIssueComments";
import EditProjectResourceDialog from "@/components/implementation/EditProjectResourceDialog";
import ConfirmDeleteDialog from "@/components/implementation/ConfirmDeleteDialog";
import {
	EditTaskDialog,
	EditDeliverableDialog,
	EditExpenseDialog,
} from "@/components/implementation/ImplementationEditDialogs";
import { AttachmentTableCell } from "@/components/implementation/AttachmentTableCell";
import { ReviewApprovalDialog } from "@/components/implementation/ReviewApprovalDialog";
import { TaskApprovalStatus } from "@/components/implementation/TaskApprovalStatus";
import SubmitTaskWorkDialog from "@/components/implementation/SubmitTaskWorkDialog";
import { canReviewTaskAtStage, getReviewStepDescription } from "@/constants/task-approval";
import milestoneService, { type Milestone } from "@/api/services/milestoneService";
import EditMilestoneDialog from "@/components/implementation/EditMilestoneDialog";
import ImplementationTimelineSection from "@/components/implementation/ImplementationTimelineSection";
import documentService, { type Document } from "@/api/services/documentService";
import {
	IMPLEMENTATION_PHASES,
	taskBelongsToPhase,
	getPhaseLabel,
	type ImplementationPhase,
} from "@/constants/implementation-phases";

export default function ImplementationProjectDetailPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const basePath = useImplementationBasePath();
	const location = useLocation();
	const portalBase = usePortalBasePath();
	const isTeamPortal = isProjectTeamPortal(location.pathname);
	const viewerPortalActive = isViewerPortal(location.pathname);
	const { formatCurrency } = useCurrencyFormat();
	const controlPanel = useControlPanelContext();
	const { departmentId, departmentName } = useCurrentUserDepartment();
	const staff = useStaffInfo();

	const [project, setProject] = useState<Project | null>(null);
	const [tasks, setTasks] = useState<Task[]>([]);
	const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
	const [expenses, setExpenses] = useState<any[]>([]);
	const [teamMembers, setTeamMembers] = useState<ProjectTeamResourceMember[]>([]);
	const [, setProjectAssignments] = useState<ProjectAssignment[]>([]);
	const [isLoadingTeamMembers, setIsLoadingTeamMembers] = useState(false);
	const [currentUserProjectRole, setCurrentUserProjectRole] = useState<string | null>(null);
	const [risks, setRisks] = useState<RiskIssueListItem[]>([]);
	const [milestones, setMilestones] = useState<Milestone[]>([]);
	const [documents, setDocuments] = useState<Document[]>([]);
	const [workReports, setWorkReports] = useState<WorkReport[]>([]);
	const [fieldReports, setFieldReports] = useState<any[]>([]);
	const [projectReports, setProjectReports] = useState<any>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [activeTab, setActiveTab] = useState(() => searchParams.get("tab") || "overview");

	useEffect(() => {
		const tab = searchParams.get("tab");
		const phase = searchParams.get("phase");
		if (tab) {
			setActiveTab(tab);
		}
		if (phase) {
			setSelectedPhase(phase);
		}
	}, [searchParams]);
	const [reportsTab, setReportsTab] = useState("work-reports");
	const [selectedPhase, setSelectedPhase] = useState(() => searchParams.get("phase") || "all");
	const [selectedReport, setSelectedReport] = useState<WorkReport | null>(null);
	const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
	const [reviewNotes, setReviewNotes] = useState("");
	const [loadingReports, setLoadingReports] = useState(false);
	const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);
	const [assignUsersDialogOpen, setAssignUsersDialogOpen] = useState(false);
	const [editRiskIssue, setEditRiskIssue] = useState<RiskIssueListItem | null>(null);
	const [editResource, setEditResource] = useState<ProjectTeamResourceMember | null>(null);
	const [editTask, setEditTask] = useState<Task | null>(null);
	const [editDeliverable, setEditDeliverable] = useState<Deliverable | null>(null);
	const [editExpense, setEditExpense] = useState<any | null>(null);
	const [editMilestone, setEditMilestone] = useState<Milestone | null>(null);
	const [createMilestonePhase, setCreateMilestonePhase] = useState<ImplementationPhase | null>(null);
	const [deleteTarget, setDeleteTarget] = useState<{ kind: string; id: number | string; label: string } | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [reviewTaskTarget, setReviewTaskTarget] = useState<Task | null>(null);
	const [submitTaskTarget, setSubmitTaskTarget] = useState<Task | null>(null);
	const [reviewDeliverableTarget, setReviewDeliverableTarget] = useState<Deliverable | null>(null);
	const [isInitializingWorkflow, setIsInitializingWorkflow] = useState(false);
	const projectPermissions = useProjectTeamPermissions(resolveProjectDbId(project));
	const staffDbId = staff?.id ? parseInt(String(staff.id), 10) : null;

	const visibleExpenses = useMemo(() => {
		if (projectPermissions.canViewFullFinance) return expenses;
		if (!staffDbId) return [];
		return expenses.filter(
			(expense) => expense.submittedBy === staffDbId || String(expense.submittedBy) === String(staffDbId),
		);
	}, [expenses, projectPermissions.canViewFullFinance, staffDbId]);

	const filteredTasks = useMemo(() => {
		if (selectedPhase === "all") return tasks;
		return tasks.filter((task) => taskBelongsToPhase(task, selectedPhase));
	}, [tasks, selectedPhase]);

	useEffect(() => {
		if (id) {
			loadProjectData();
		}
	}, [id, departmentId, departmentName]);

	// Reload data when items are created
	useEffect(() => {
		const handleTaskCreated = () => {
			if (id && project) {
				const projectId = project.dbId || parseInt(project.id || "0");
				loadTasks(projectId);
			}
		};
		const handleDeliverableCreated = () => {
			if (id && project) {
				const projectId = project.dbId || parseInt(project.id || "0");
				loadDeliverables(projectId);
			}
		};
		const handleExpenseCreated = () => {
			if (id && project) {
				const projectId = project.dbId || parseInt(project.id || "0");
				loadExpenses(projectId);
			}
		};
		const handleRiskCreated = () => {
			const projectDbId = resolveProjectDbId(project);
			if (projectDbId) loadRisks(projectDbId);
		};

		window.addEventListener("taskCreated", handleTaskCreated);
		window.addEventListener("deliverableCreated", handleDeliverableCreated);
		window.addEventListener("expenseCreated", handleExpenseCreated);
		window.addEventListener("riskCreated", handleRiskCreated);

		return () => {
			window.removeEventListener("taskCreated", handleTaskCreated);
			window.removeEventListener("deliverableCreated", handleDeliverableCreated);
			window.removeEventListener("expenseCreated", handleExpenseCreated);
			window.removeEventListener("riskCreated", handleRiskCreated);
		};
	}, [id, project]);

	const loadProjectData = async () => {
		try {
			setIsLoading(true);

			// Get logged-in user's email for permission check
			const userEmail = staff?.email || null;
			const userRole = staff?.role?.toLowerCase() || "";
			const isSuperAdmin =
				userRole === "superadmin" || userRole === "finance" || userRole === "admin" || userRole === "administrator";

			if (!userEmail && !isSuperAdmin) {
				console.warn("User email not found in staff info");
				toast.error("Unable to verify project assignment");
				setIsLoading(false);
				return;
			}

			// Load project (URL may be project id or implementation id)
			if (id) {
				let projectData: Project | null = null;

				const projectResponse = await projectService.getProjectById(id);
				if (projectResponse.success && projectResponse.data) {
					projectData = projectResponse.data;
				} else {
					try {
						const implResponse = await implementationService.getImplementationById(id);
						if (implResponse.success && implResponse.data?.projectId) {
							const linkedProject = await projectService.getProjectById(implResponse.data.projectId);
							if (linkedProject.success && linkedProject.data) {
								projectData = linkedProject.data;
							}
						}
					} catch {
						// fall through to not-found handling below
					}
				}

				if (projectData) {
					const projectId = resolveProjectDbId(projectData);

					if (!projectId) {
						toast.error("Could not resolve project ID for this implementation");
						setIsLoading(false);
						return;
					}

					let assignments: ProjectAssignment[] = [];
					try {
						const assignmentResponse = await projectAssignmentService.getProjectAssignments({
							projectId,
							limit: 1000,
						});
						if (assignmentResponse.success && Array.isArray(assignmentResponse.data)) {
							assignments = assignmentResponse.data;
							setProjectAssignments(assignments);
						}
					} catch (error) {
						console.error("Error loading project assignments:", error);
					}

					const userAssignment = assignments.find(
						(assignment) =>
							assignment.staffEmail?.toLowerCase() === userEmail?.toLowerCase() &&
							["active", "pending"].includes(assignment.status || "active"),
					);
					setCurrentUserProjectRole(userAssignment?.role || null);

					// Verify project access: team assignment, assignedTo, manager, PM portal, or elevated role
					const isPmPortalUser = isProjectManagerPortalStaff(staff);
					if (!isSuperAdmin && userEmail && !isPmPortalUser) {
						const assignedTo = projectData.assignedTo || "";
						const assignedEmails = assignedTo
							.split(",")
							.map((email: string) => email.trim())
							.filter(Boolean);
						const isAssigned = assignedEmails.includes(userEmail);
						const managerName = `${staff?.firstName || ""} ${staff?.lastName || ""}`.trim();
						const isManager = Boolean(projectData.manager && managerName && projectData.manager === managerName);
						const isOnProjectTeam = Boolean(userAssignment);

						if (!isAssigned && !isManager && !isOnProjectTeam) {
							toast.error("You don't have access to this project");
							navigate(basePath);
							return;
						}
					}

					setProject(projectData);

					// Load related data
					await Promise.all([
						loadTasks(projectId),
						loadDeliverables(projectId),
						loadExpenses(projectId),
						loadTeamMembers(projectId),
						loadRisks(projectId),
						loadMilestones(projectId),
						loadDocuments(projectId),
						loadWorkReports(projectId),
						loadFieldReports(projectId),
						loadProjectReports(projectId),
					]);
				} else {
					toast.error("Project not found for this implementation");
					navigate(basePath);
				}
			}
		} catch (error: any) {
			console.error("Error loading project data:", error);
			toast.error("Failed to load project data");
		} finally {
			setIsLoading(false);
		}
	};

	const loadTasks = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const response = await taskService.getTasks({ projectId: numProjectId, limit: 1000 });
			if (response.success && response.data) {
				setTasks(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading tasks:", error);
		}
	};

	const loadDeliverables = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const response = await deliverableService.getDeliverables({ projectId: numProjectId, limit: 1000 });
			if (response.success && response.data) {
				setDeliverables(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading deliverables:", error);
		}
	};

	const loadExpenses = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const params: any = { limit: 1000, projectId: numProjectId };
			const response = await expenseService.getExpenses(params);
			if (response.success && response.data) {
				const expenseList = Array.isArray(response.data) ? response.data : [];
				setExpenses(expenseList);
				const spent = expenseList
					.filter((e) => e.status !== "rejected")
					.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
				setProject((prev) => (prev ? { ...prev, spent } : prev));
			}
		} catch (error) {
			console.error("Error loading expenses:", error);
		}
	};

	const loadTeamMembers = async (projectId: number) => {
		const numericProjectId = Number(projectId);
		if (!numericProjectId || Number.isNaN(numericProjectId)) {
			console.error("Invalid project ID for team resources:", projectId);
			setTeamMembers([]);
			return;
		}

		try {
			setIsLoadingTeamMembers(true);
			const response = await projectTeamService.getProjectResources(numericProjectId);
			if (response.success && response.data) {
				setTeamMembers(response.data.members || []);
				setProjectAssignments(response.data.assignments || []);
				setProject((prev) =>
					prev
						? {
								...prev,
								teamSize: response.data!.teamSize ?? prev.teamSize,
								assignedTo: response.data!.project?.assignedTo ?? prev.assignedTo,
							}
						: prev,
				);
				return;
			}

			setTeamMembers([]);
		} catch (error) {
			console.error("Error loading team members:", error);
			try {
				const assignmentResponse = await projectAssignmentService.getProjectAssignments({
					projectId: numericProjectId,
					limit: 1000,
				});
				if (assignmentResponse.success && Array.isArray(assignmentResponse.data)) {
					setProjectAssignments(assignmentResponse.data);
					setTeamMembers(
						assignmentResponse.data.map((assignment) => ({
							id: assignment.staffId,
							dbId: assignment.staffId,
							firstName: assignment.staffName?.split(" ")[0] || assignment.staffName || "Unknown",
							lastName: assignment.staffName?.split(" ").slice(1).join(" ") || "",
							email: assignment.staffEmail,
							position: assignment.staffPosition,
							department: assignment.departmentName,
							projectRole: assignment.role || "contributor",
							assignmentStatus: assignment.status || "active",
							assignmentId: assignment.dbId,
						})),
					);
				}
			} catch (fallbackError) {
				console.error("Error loading team members fallback:", fallbackError);
			}
		} finally {
			setIsLoadingTeamMembers(false);
		}
	};

	const reloadProjectTeam = async () => {
		const projectDbId = resolveProjectDbId(project);
		if (!projectDbId) return;
		await loadTeamMembers(projectDbId);
	};

	const handleCreatedTeamUser = async (member: CreatedProjectTeamMember) => {
		if (member.staff) {
			const optimisticMember: ProjectTeamResourceMember = {
				id: member.staffId,
				dbId: member.staffId,
				firstName: member.staff.firstName,
				lastName: member.staff.lastName,
				staffName: `${member.staff.firstName} ${member.staff.lastName}`.trim(),
				email: member.staff.email,
				position: member.staff.position,
				department: member.staff.department || member.staff.departmentName,
				projectRole: member.role,
				assignmentStatus: "active",
			};

			setTeamMembers((prev) => {
				const exists = prev.some((item) => item.id === member.staffId);
				if (exists) {
					return prev.map((item) => (item.id === member.staffId ? { ...item, ...optimisticMember } : item));
				}
				return [...prev, optimisticMember];
			});
		}

		await reloadProjectTeam();
	};

	const handleAssignTeamMembers = async (members: TeamMemberAssignment[]) => {
		const projectDbId = resolveProjectDbId(project);
		if (!projectDbId) {
			toast.error("Project ID is missing");
			return;
		}

		const response = await projectTeamService.assignMembers(projectDbId, members);
		if (!response.success) {
			throw new Error(response.message || "Failed to assign team members");
		}

		toast.success(response.message || "Team members assigned successfully");
		await reloadProjectTeam();
	};

	const loadRisks = async (projectId?: number | null) => {
		const resolvedProjectId = projectId ?? resolveProjectDbId(project);
		if (!resolvedProjectId) {
			setRisks([]);
			return;
		}

		try {
			const [risksResponse, issuesResponse] = await Promise.all([
				riskService.getRisks({ projectId: resolvedProjectId, limit: 200 }),
				riskService.getIssues({ projectId: resolvedProjectId, limit: 200 }),
			]);

			const combined: RiskIssueListItem[] = [
				...(risksResponse.data || []).map((risk) => ({
					itemType: "risk" as const,
					dbId: risk.dbId,
					id: risk.id,
					title: risk.title,
					description: risk.description,
					priority: risk.priority || risk.severity,
					severity: risk.severity,
					status: risk.status,
					mitigationStrategy: risk.mitigationStrategy,
				})),
				...(issuesResponse.data || []).map((issue) => ({
					itemType: "issue" as const,
					dbId: issue.dbId,
					id: issue.id,
					title: issue.title,
					description: issue.description,
					priority: issue.priority || issue.severity,
					severity: issue.severity,
					status: issue.status,
					resolution: issue.resolution,
				})),
			];

			setRisks(combined);
		} catch (error) {
			console.error("Error loading risks:", error);
			setRisks([]);
		}
	};

	const loadMilestones = async (projectId?: number | null) => {
		const resolvedProjectId = projectId ?? resolveProjectDbId(project);
		if (!resolvedProjectId) {
			setMilestones([]);
			return;
		}

		try {
			const response = await milestoneService.getMilestones({ projectId: resolvedProjectId, limit: 100 });
			if (response.success && Array.isArray(response.data)) {
				setMilestones(response.data);
			} else {
				setMilestones([]);
			}
		} catch (error) {
			console.error("Error loading milestones:", error);
			setMilestones([]);
		}
	};

	const loadDocuments = async (projectId?: number | null) => {
		const resolvedProjectId = projectId ?? resolveProjectDbId(project);
		if (!resolvedProjectId) {
			setDocuments([]);
			return;
		}

		try {
			const response = await documentService.getDocuments({ projectId: resolvedProjectId, limit: 200 });
			if (response.success && Array.isArray(response.data)) {
				setDocuments(response.data);
			} else {
				setDocuments([]);
			}
		} catch (error) {
			console.error("Error loading documents:", error);
			setDocuments([]);
		}
	};

	const openProjectSection = (tab: string, phase?: string) => {
		setActiveTab(tab);
		const nextPhase = phase || "all";
		setSelectedPhase(nextPhase);
		const params = new URLSearchParams(searchParams);
		params.set("tab", tab);
		if (phase && phase !== "all") {
			params.set("phase", phase);
		} else {
			params.delete("phase");
		}
		setSearchParams(params, { replace: true });
	};

	const openExternalProjectTool = (path: string, phase?: string) => {
		const projectDbId = resolveProjectDbId(project);
		if (!projectDbId) return;
		const params = new URLSearchParams({ projectId: String(projectDbId) });
		if (phase && phase !== "all") {
			params.set("phase", phase);
		}
		navigate(`${path}?${params.toString()}`);
	};

	const handleInitializeWorkflow = async () => {
		const projectDbId = resolveProjectDbId(project);
		if (!projectDbId) return;

		try {
			setIsInitializingWorkflow(true);
			const response = await implementationService.startWorkflowForProject(projectDbId);
			if (!response.success) {
				toast.error(response.message || "Failed to initialize workflow");
				return;
			}
			toast.success(
				response.message ||
					"Implementation workflow initialized. Initiation and planning complete; execution in progress.",
			);
			await Promise.all([loadMilestones(projectDbId), loadTasks(projectDbId), loadDeliverables(projectDbId)]);
		} catch (error: any) {
			toast.error(error.message || "Failed to initialize workflow");
		} finally {
			setIsInitializingWorkflow(false);
		}
	};

	const handleTabChange = (tab: string) => {
		setActiveTab(tab);
		const params = new URLSearchParams(searchParams);
		params.set("tab", tab);
		if (tab !== "tasks") {
			params.delete("phase");
		}
		setSearchParams(params, { replace: true });
	};

	const handleConfirmDelete = async () => {
		if (!deleteTarget) return;

		try {
			setIsDeleting(true);
			const projectDbId = resolveProjectDbId(project);

			switch (deleteTarget.kind) {
				case "risk":
					await riskService.deleteRisk(deleteTarget.id);
					if (projectDbId) await loadRisks(projectDbId);
					break;
				case "issue":
					await riskService.deleteIssue(deleteTarget.id);
					if (projectDbId) await loadRisks(projectDbId);
					break;
				case "resource":
					await projectAssignmentService.deleteProjectAssignment(Number(deleteTarget.id));
					if (projectDbId) await loadTeamMembers(projectDbId);
					break;
				case "task":
					await taskService.deleteTask(deleteTarget.id);
					if (projectDbId) await loadTasks(projectDbId);
					break;
				case "deliverable":
					await deliverableService.deleteDeliverable(deleteTarget.id);
					if (projectDbId) await loadDeliverables(projectDbId);
					break;
				case "expense":
					await expenseService.deleteExpense(deleteTarget.id);
					if (projectDbId) await loadExpenses(projectDbId);
					break;
				case "milestone":
					await milestoneService.deleteMilestone(deleteTarget.id);
					if (projectDbId) await loadMilestones(projectDbId);
					break;
				default:
					break;
			}

			toast.success(`${deleteTarget.label} deleted successfully`);
			setDeleteTarget(null);
		} catch (error: any) {
			toast.error(error.message || "Failed to delete item");
		} finally {
			setIsDeleting(false);
		}
	};

	const handleReviewTaskApproval = async (action: "approve" | "reject", notes: string) => {
		const taskId = reviewTaskTarget?.dbId || reviewTaskTarget?.id;
		if (!taskId) return;

		const response = await taskService.reviewTask(taskId, { action, notes: notes || undefined });
		if (!response.success) {
			toast.error("Failed to review task");
			return;
		}

		toast.success(response.message || (action === "approve" ? "Task approved" : "Task rejected"));
		const projectDbId = resolveProjectDbId(project);
		if (projectDbId) await loadTasks(projectDbId);
		setReviewTaskTarget(null);
	};

	const handleReviewDeliverableApproval = async (action: "approve" | "reject", notes: string) => {
		const deliverableId = reviewDeliverableTarget?.dbId || reviewDeliverableTarget?.id;
		if (!deliverableId) return;

		const response = await deliverableService.updateDeliverable(deliverableId, {
			status: action === "approve" ? "approved" : "rejected",
			reviewComments: notes || null,
			reviewDate: new Date().toISOString().split("T")[0],
			approvalDate: action === "approve" ? new Date().toISOString().split("T")[0] : null,
			reviewedBy: staff?.id || null,
			reviewedByName: staff ? `${staff.firstName || ""} ${staff.lastName || ""}`.trim() : null,
		});

		if (!response.success) {
			toast.error("Failed to review deliverable");
			return;
		}

		toast.success(action === "approve" ? "Deliverable approved" : "Deliverable rejected");
		const projectDbId = resolveProjectDbId(project);
		if (projectDbId) await loadDeliverables(projectDbId);
		setReviewDeliverableTarget(null);
	};

	const resourceAssignableRoles = projectPermissions.isElevated
		? getAssignableRolesForCreator(null, true)
		: projectPermissions.assignableRoles.length > 0
			? projectPermissions.assignableRoles
			: getAssignableRolesForCreator(projectPermissions.role, false);

	const loadWorkReports = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const response = await workReportService.getWorkReports({ projectId: numProjectId, limit: 1000 });
			if (response.success && response.data) {
				setWorkReports(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading work reports:", error);
		}
	};

	const loadFieldReports = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const response = await fieldReportService.getFieldReports({ projectId: numProjectId, limit: 1000 });
			if (response.success && response.data) {
				setFieldReports(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading field reports:", error);
			// Field reports might not exist, set empty array
			setFieldReports([]);
		}
	};

	const loadProjectReports = async (projectId: any) => {
		try {
			setLoadingReports(true);
			const numProjectId = typeof projectId === "string" ? parseInt(projectId, 10) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;

			const [implementationResponse, performanceResponse, metricsResponse, statsResponse] = await Promise.all([
				projectReportService.getImplementationReport({ projectId: numProjectId }),
				projectReportService.getPerformanceReport({ projectId: numProjectId }),
				projectReportService.getMetricsReport({ projectId: numProjectId }),
				projectReportService.getReportStats({ projectId: numProjectId }),
			]);

			setProjectReports({
				implementation: implementationResponse,
				performance: performanceResponse,
				metrics: metricsResponse,
				stats: statsResponse,
			});
		} catch (error) {
			console.error("Error loading project reports:", error);
			toast.error("Failed to load project performance reports");
			setProjectReports(null);
		} finally {
			setLoadingReports(false);
		}
	};

	const formatReportLabel = (value?: string | null) => {
		if (!value) return "N/A";
		return value.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
	};

	const handleExportReport = async (format: "pdf" | "excel") => {
		const projectId = resolveProjectDbId(project);
		if (!projectId) {
			toast.error("Could not resolve project ID");
			return;
		}
		const safeName = (project?.name || "project").toLowerCase().replace(/[^a-z0-9]+/g, "-");
		try {
			await projectReportService.downloadReport(
				"implementation",
				format,
				{ projectId },
				`${safeName}-implementation-report.${format === "pdf" ? "pdf" : "csv"}`,
			);
			toast.success(`Report exported as ${format === "pdf" ? "PDF" : "CSV"}`);
		} catch (error: any) {
			toast.error(error.message || "Failed to export report");
		}
	};

	const handleReviewReport = async (report: WorkReport, status: "reviewed" | "approved") => {
		try {
			const reportId = report.dbId || parseInt(report.id || "0");
			await workReportService.reviewWorkReport(reportId, status, reviewNotes);
			toast.success(`Work report ${status} successfully`);
			setReviewDialogOpen(false);
			setReviewNotes("");
			setSelectedReport(null);
			if (project) {
				const projectId = resolveProjectDbId(project);
				if (projectId) await loadWorkReports(projectId);
			}
		} catch (error: any) {
			console.error("Error reviewing work report:", error);
			toast.error(error.message || "Failed to review work report");
		}
	};

	const getTaskNamesFromReport = (report: WorkReport): string[] => {
		const taskNames: string[] = [];
		if (report.tasksCompleted && Array.isArray(report.tasksCompleted)) {
			taskNames.push(...report.tasksCompleted);
		}
		if (report.tasksInProgress && Array.isArray(report.tasksInProgress)) {
			taskNames.push(...report.tasksInProgress);
		}
		return taskNames;
	};

	const getMilestoneForPhase = (phaseValue: string) => milestones.find((milestone) => milestone.phase === phaseValue);

	const handleSetPhaseActive = async (milestone: Milestone) => {
		const milestoneId = milestone.id;
		if (!milestoneId) return;

		try {
			const today = new Date().toISOString().split("T")[0];
			const activeMilestones = milestones.filter((item) => item.status === "in_progress" && item.id !== milestoneId);

			await Promise.all(
				activeMilestones.map((item) =>
					milestoneService.updateMilestone(item.id!, {
						status: item.progress && item.progress >= 100 ? "completed" : "pending",
					}),
				),
			);

			await milestoneService.updateMilestone(milestoneId, {
				status: "in_progress",
				progress: milestone.progress && milestone.progress > 0 ? milestone.progress : 10,
				actualDate: milestone.actualDate || today,
			});

			toast.success("Phase set to in progress");
			const projectDbId = resolveProjectDbId(project);
			if (projectDbId) await loadMilestones(projectDbId);
		} catch (error: any) {
			toast.error(error.message || "Failed to update phase status");
		}
	};

	const handleMarkPhaseComplete = async (milestone: Milestone) => {
		const milestoneId = milestone.id;
		if (!milestoneId) return;

		try {
			const today = new Date().toISOString().split("T")[0];
			await milestoneService.updateMilestone(milestoneId, {
				status: "completed",
				progress: 100,
				actualDate: milestone.actualDate || today,
			});
			toast.success("Phase marked as completed");
			const projectDbId = resolveProjectDbId(project);
			if (projectDbId) await loadMilestones(projectDbId);
		} catch (error: any) {
			toast.error(error.message || "Failed to complete phase");
		}
	};

	const handleAdvancePhase = async () => {
		const activePhase = getCurrentPhase();
		const currentIndex = IMPLEMENTATION_PHASES.findIndex((phase) => phase.value === activePhase);
		if (currentIndex < 0 || currentIndex >= IMPLEMENTATION_PHASES.length - 1) {
			toast.error("No next phase available");
			return;
		}

		const currentMilestone = getMilestoneForPhase(activePhase);
		const nextPhase = IMPLEMENTATION_PHASES[currentIndex + 1];
		const nextMilestone = getMilestoneForPhase(nextPhase.value);

		if (!nextMilestone?.id) {
			toast.error(`Create the "${nextPhase.shortLabel}" milestone before advancing`);
			setCreateMilestonePhase(nextPhase);
			return;
		}

		try {
			const today = new Date().toISOString().split("T")[0];

			if (currentMilestone?.id) {
				await milestoneService.updateMilestone(currentMilestone.id, {
					status: "completed",
					progress: 100,
					actualDate: currentMilestone.actualDate || today,
				});
			}

			await milestoneService.updateMilestone(nextMilestone.id, {
				status: "in_progress",
				progress: nextMilestone.progress && nextMilestone.progress > 0 ? nextMilestone.progress : 10,
				actualDate: nextMilestone.actualDate || today,
			});

			toast.success(`Advanced to ${nextPhase.shortLabel}`);
			const projectDbId = resolveProjectDbId(project);
			if (projectDbId) await loadMilestones(projectDbId);
		} catch (error: any) {
			toast.error(error.message || "Failed to advance phase");
		}
	};

	const getCurrentPhase = () => {
		const activeMilestone = milestones.find((m) => m.status === "in_progress" && m.phase);
		if (activeMilestone?.phase) return activeMilestone.phase;

		if (milestones.length === 0) {
			return "initiation";
		}

		if (!project) return "initiation";
		const status = project.status;
		if (status === "planning") return "initiation";
		if (status === "completed") return "closure";
		if (status === "ongoing" || status === "near_completion") return "execution";
		return "initiation";
	};

	const getPhaseDisplay = (phaseValue: string) => {
		const milestone = getMilestoneForPhase(phaseValue);
		if (milestone) {
			const isCompleted = milestone.status === "completed";
			const isActive = milestone.status === "in_progress";
			const isDelayed = milestone.status === "delayed";
			return {
				isCompleted,
				isActive,
				isDelayed,
				label: isCompleted ? "Completed" : isActive ? "In Progress" : isDelayed ? "Delayed" : "Not Started",
			};
		}

		if (milestones.length === 0) {
			return {
				isCompleted: false,
				isActive: false,
				isDelayed: false,
				label: "Not Started",
			};
		}

		const currentPhase = getCurrentPhase();
		const currentIndex = IMPLEMENTATION_PHASES.findIndex((p) => p.value === currentPhase);
		const phaseIndex = IMPLEMENTATION_PHASES.findIndex((p) => p.value === phaseValue);
		const isCompleted = currentIndex > phaseIndex;
		const isActive = phaseValue === currentPhase;
		return {
			isCompleted,
			isActive,
			isDelayed: false,
			label: isCompleted ? "Completed" : isActive ? "In Progress" : "Not Started",
		};
	};

	const getStatusBadgeVariant = (status?: string) => {
		if (!status) return "secondary";
		const statusMap: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
			planning: "secondary",
			ongoing: "default",
			near_completion: "default",
			completed: "default",
			overdue: "destructive",
			on_hold: "outline",
			cancelled: "secondary",
		};
		return statusMap[status] || "secondary";
	};

	const formatDate = (dateString?: string) => {
		if (!dateString) return "N/A";
		try {
			return new Date(dateString).toLocaleDateString("en-US", {
				year: "numeric",
				month: "short",
				day: "numeric",
			});
		} catch {
			return dateString;
		}
	};

	// Calculate metrics
	const metrics = useMemo(() => {
		if (!project) return null;

		const totalTasks = tasks.length;
		const completedTasks = tasks.filter((t) => t.status === "completed").length;
		const inProgressTasks = tasks.filter((t) => t.status === "in_progress").length;
		const overdueTasks = tasks.filter((t) => t.status === "overdue").length;

		const totalDeliverables = deliverables.length;
		const approvedDeliverables = deliverables.filter((d) => d.status === "approved").length;
		const pendingDeliverables = deliverables.filter(
			(d) => d.status === "pending_review" || d.status === "under_review",
		).length;

		const totalExpenses = (projectPermissions.canViewFullFinance ? expenses : visibleExpenses)
			.filter((e) => e.status !== "rejected")
			.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
		const budgetRemaining = (project.budget || 0) - totalExpenses;
		const budgetUtilization = project.budget > 0 ? (totalExpenses / project.budget) * 100 : 0;

		return {
			tasks: { total: totalTasks, completed: completedTasks, inProgress: inProgressTasks, overdue: overdueTasks },
			deliverables: { total: totalDeliverables, approved: approvedDeliverables, pending: pendingDeliverables },
			financial: { totalExpenses, budgetRemaining, budgetUtilization, budget: project.budget || 0 },
		};
	}, [project, tasks, deliverables, expenses, visibleExpenses, projectPermissions.canViewFullFinance]);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
				<Text className="ml-3">Loading project data...</Text>
			</div>
		);
	}

	if (!project) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<Text>Project not found</Text>
			</div>
		);
	}

	const currentPhase = getCurrentPhase();
	const isSuperAdminProjectHub =
		location.pathname.startsWith("/projects/implementation") && projectPermissions.isElevated;

	return (
		<div className="space-y-6">
			{isSuperAdminProjectHub && (
				<Card className="border-primary/30 bg-primary/5">
					<CardContent className="py-4">
						<div className="flex flex-wrap items-center justify-between gap-3">
							<div className="flex items-center gap-3">
								<Icon icon="solar:shield-user-bold-duotone" size={24} className="text-primary" />
								<div>
									<Text className="font-semibold">SuperAdmin project workspace</Text>
									<Text variant="body2" className="text-muted-foreground">
										Full management access for this project — phases, tasks, team, risks, finances, and deliverables.
									</Text>
								</div>
							</div>
							<Badge variant="default">Managing all projects</Badge>
						</div>
					</CardContent>
				</Card>
			)}

			{/* Project Header */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-4">
							<Button variant="ghost" size="sm" onClick={() => navigate(basePath)}>
								<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
								{isSuperAdminProjectHub ? "Back to All Projects" : "Back to Projects"}
							</Button>
							<div>
								<CardTitle className="text-2xl">{project.name}</CardTitle>
								<CardDescription>
									{project.client} • {project.department || "N/A"} • Project Code: {project.id}
								</CardDescription>
							</div>
						</div>
						<div className="flex items-center gap-2">
							{currentUserProjectRole && (
								<Badge variant={canManageProject(currentUserProjectRole) ? "default" : "outline"}>
									Your role: {formatProjectRole(currentUserProjectRole)}
								</Badge>
							)}
							<Badge variant={getStatusBadgeVariant(project.status)}>
								{project.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase()) || "N/A"}
							</Badge>
							<Badge
								variant={
									project.priority === "critical"
										? "destructive"
										: project.priority === "high"
											? "secondary"
											: "default"
								}
							>
								{project.priority?.replace(/\b\w/g, (l) => l.toUpperCase()) || "N/A"}
							</Badge>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{(projectPermissions.isViewer || viewerPortalActive) && (
						<div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/100/10 px-4 py-4 text-sm text-amber-950 dark:text-amber-100">
							<div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
								<div>
									<p className="font-semibold">Viewer access — read only</p>
									<p className="mt-1 text-amber-800">
										You can review project progress, access contracts, export reports, and comment on risks & issues.
										Changes are not allowed.
									</p>
								</div>
								<div className="flex flex-wrap gap-2">
									<Button size="sm" variant="outline" onClick={() => navigate(portalPath(portalBase, "/contracts"))}>
										<Icon icon="solar:document-bold-duotone" size={16} className="mr-1" />
										Contracts
									</Button>
									<Button size="sm" variant="outline" onClick={() => navigate(portalPath(portalBase, "/exports"))}>
										<Icon icon="solar:download-bold-duotone" size={16} className="mr-1" />
										Export Reports
									</Button>
									<Button size="sm" variant="outline" onClick={() => setActiveTab("reports")}>
										Project Report
									</Button>
								</div>
							</div>
						</div>
					)}
					{isTeamPortal && currentUserProjectRole && (
						<div className="mb-4 rounded-lg border border-blue-500/40 bg-blue-500/100/10 px-4 py-4">
							<div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
								<div>
									<Text className="font-semibold text-blue-950 dark:text-blue-100">
										Your assignment: {formatProjectRole(currentUserProjectRole)}
									</Text>
									<ul className="mt-2 text-sm text-blue-800 list-disc pl-5 space-y-1">
										{getRoleCapabilities(currentUserProjectRole)
											.slice(0, 3)
											.map((item) => (
												<li key={item}>{item}</li>
											))}
									</ul>
								</div>
								<div className="flex flex-wrap gap-2">
									<Button size="sm" variant="outline" onClick={() => setActiveTab("tasks")}>
										My Tasks
									</Button>
									{projectPermissions.canContribute && (
										<Button
											size="sm"
											variant="outline"
											onClick={() =>
												navigate(`${portalBase}/work-reports/create?projectId=${project.dbId || project.id}`)
											}
										>
											Submit Report
										</Button>
									)}
									{(projectPermissions.canManage || projectPermissions.canContribute) && (
										<Button size="sm" variant="outline" onClick={() => setActiveTab("deliverables")}>
											Deliverables
										</Button>
									)}
								</div>
							</div>
						</div>
					)}
					<div className="space-y-4">
						{/* Progress Bar */}
						<div>
							<div className="flex items-center justify-between mb-2">
								<Text className="text-sm font-medium">Overall Progress</Text>
								<Text className="text-sm font-bold">{project.progress || 0}%</Text>
							</div>
							<Progress value={project.progress || 0} className="h-3" />
						</div>

						{/* Phase Indicator */}
						<div className="grid grid-cols-6 gap-2">
							{IMPLEMENTATION_PHASES.map((phase) => {
								const { isActive, isCompleted, label } = getPhaseDisplay(phase.value);
								return (
									<div
										key={phase.value}
										className={`p-3 rounded-lg border-2 text-center transition-all ${
											isActive
												? "border-primary bg-primary/10"
												: isCompleted
													? "border-emerald-500/70 bg-emerald-500/10"
													: "border-border bg-muted/50"
										}`}
									>
										<Icon
											icon={phase.icon}
											size={24}
											className={`mx-auto mb-1 ${
												isActive
													? "text-primary"
													: isCompleted
														? "text-emerald-600 dark:text-emerald-400"
														: "text-muted-foreground"
											}`}
										/>
										<Text variant="body2" className={`text-xs ${isActive ? "font-bold" : ""}`}>
											{phase.label.split(".")[0]}
										</Text>
									</div>
								);
							})}
						</div>

						{/* Quick Stats */}
						<div
							className={`grid gap-4 pt-4 border-t ${projectPermissions.canViewFullFinance ? "grid-cols-4" : "grid-cols-1"}`}
						>
							{projectPermissions.canViewFullFinance ? (
								<>
									<div>
										<Text variant="body2" className="text-muted-foreground">
											Budget
										</Text>
										<Text className="font-bold">{formatCurrency(project.budget || 0)}</Text>
									</div>
									<div>
										<Text variant="body2" className="text-muted-foreground">
											Spent
										</Text>
										<Text className="font-bold text-red-600">
											{formatCurrency(metrics?.financial.totalExpenses || 0)}
										</Text>
									</div>
									<div>
										<Text variant="body2" className="text-muted-foreground">
											Remaining
										</Text>
										<Text className="font-bold text-green-600">
											{formatCurrency(metrics?.financial.budgetRemaining || 0)}
										</Text>
									</div>
								</>
							) : (
								<div>
									<Text variant="body2" className="text-muted-foreground">
										Finance access
									</Text>
									<Text className="font-bold">Budget details restricted</Text>
									<Text variant="body2" className="text-muted-foreground mt-1">
										{projectPermissions.isViewer || viewerPortalActive
											? "View-only access — expense requests are not available for your role."
											: "You can submit expense requests from the Financial tab."}
									</Text>
								</div>
							)}
							<div>
								<Text variant="body2" className="text-muted-foreground">
									Timeline
								</Text>
								<Text className="font-bold">
									{formatDate(project.startDate)} - {formatDate(project.endDate)}
								</Text>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Main Content Tabs */}
			<Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
				<TabsList className="grid w-full grid-cols-9">
					<TabsTrigger value="overview">Overview</TabsTrigger>
					<TabsTrigger value="tasks">Tasks</TabsTrigger>
					<TabsTrigger value="deliverables">Deliverables</TabsTrigger>
					<TabsTrigger value="financial">Financial</TabsTrigger>
					<TabsTrigger value="resources">Resources</TabsTrigger>
					<TabsTrigger value="risks">Risks & Issues</TabsTrigger>
					<TabsTrigger value="quality">Quality</TabsTrigger>
					<TabsTrigger value="transport">Transport</TabsTrigger>
					<TabsTrigger value="reports">Reports</TabsTrigger>
				</TabsList>

				{/* Overview Tab */}
				<TabsContent value="overview" className="space-y-6">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<Card>
							<CardHeader>
								<CardTitle className="text-sm">Task Progress</CardTitle>
							</CardHeader>
							<CardContent>
								{metrics && (
									<>
										<div className="text-2xl font-bold">
											{metrics.tasks.completed} / {metrics.tasks.total}
										</div>
										<Text variant="body2" className="text-muted-foreground">
											{metrics.tasks.total > 0 ? Math.round((metrics.tasks.completed / metrics.tasks.total) * 100) : 0}%
											completed
										</Text>
										<div className="mt-2 space-y-1">
											<Text variant="body2" className="text-green-600">
												✓ {metrics.tasks.completed} Completed
											</Text>
											<Text variant="body2" className="text-blue-600">
												⟳ {metrics.tasks.inProgress} In Progress
											</Text>
											<Text variant="body2" className="text-red-600">
												⚠ {metrics.tasks.overdue} Overdue
											</Text>
										</div>
									</>
								)}
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle className="text-sm">Deliverables Status</CardTitle>
							</CardHeader>
							<CardContent>
								{metrics && (
									<>
										<div className="text-2xl font-bold">
											{metrics.deliverables.approved} / {metrics.deliverables.total}
										</div>
										<Text variant="body2" className="text-muted-foreground">
											Approved deliverables
										</Text>
										<div className="mt-2 space-y-1">
											<Text variant="body2" className="text-green-600">
												✓ {metrics.deliverables.approved} Approved
											</Text>
											<Text variant="body2" className="text-yellow-600">
												⏳ {metrics.deliverables.pending} Pending
											</Text>
										</div>
									</>
								)}
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle className="text-sm">
									{projectPermissions.canViewFullFinance ? "Budget Utilization" : "My Expense Requests"}
								</CardTitle>
							</CardHeader>
							<CardContent>
								{metrics && projectPermissions.canViewFullFinance ? (
									<>
										<div className="text-2xl font-bold">{Math.round(metrics.financial.budgetUtilization)}%</div>
										<Text variant="body2" className="text-muted-foreground">
											{formatCurrency(metrics.financial.totalExpenses)} of {formatCurrency(metrics.financial.budget)}
										</Text>
										<Progress value={metrics.financial.budgetUtilization} className="mt-2" />
										<Text variant="body2" className="mt-2 text-green-600">
											Remaining: {formatCurrency(metrics.financial.budgetRemaining)}
										</Text>
									</>
								) : (
									<>
										<div className="text-2xl font-bold">{visibleExpenses.length}</div>
										<Text variant="body2" className="text-muted-foreground">
											{visibleExpenses.filter((e) => e.status === "pending").length} pending approval
										</Text>
										{projectPermissions.canRequestExpense && (
											<Button
												variant="outline"
												size="sm"
												className="mt-3"
												onClick={() => navigate(`${basePath}/${id}/add-expense`)}
											>
												Request Expense
											</Button>
										)}
									</>
								)}
							</CardContent>
						</Card>
					</div>

					<ImplementationTimelineSection
						milestones={milestones}
						tasks={tasks}
						deliverables={deliverables}
						documents={documents}
						projectId={resolveProjectDbId(project) || 0}
						canManage={projectPermissions.canManage}
						formatDate={formatDate}
						getMilestoneForPhase={getMilestoneForPhase}
						getPhaseDisplay={getPhaseDisplay}
						onAdvancePhase={handleAdvancePhase}
						onEditMilestone={setEditMilestone}
						onCreateMilestone={(phase) => {
							if (getMilestoneForPhase(phase.value)) {
								toast.error(`A milestone already exists for ${phase.shortLabel}. Edit the existing one instead.`);
								return;
							}
							setCreateMilestonePhase(phase);
						}}
						onDeleteMilestone={(milestone, label) => setDeleteTarget({ kind: "milestone", id: milestone.id!, label })}
						onSetPhaseActive={handleSetPhaseActive}
						onMarkPhaseComplete={handleMarkPhaseComplete}
						onOpenTasks={(phase) => openProjectSection("tasks", phase)}
						onOpenDeliverables={() => openProjectSection("deliverables")}
						onOpenTimeline={() => openExternalProjectTool("/projects/timelines")}
						onOpenDocuments={() => openExternalProjectTool("/projects/documents")}
						onOpenTaskManagement={() => openExternalProjectTool("/projects/tasks")}
						onInitializeWorkflow={handleInitializeWorkflow}
						isInitializingWorkflow={isInitializingWorkflow}
					/>
				</TabsContent>

				{/* Tasks Tab */}
				<TabsContent value="tasks" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between gap-4 flex-wrap">
								<div>
									<CardTitle>Task Execution</CardTitle>
									<CardDescription>
										{selectedPhase !== "all"
											? `Tasks for ${getPhaseLabel(selectedPhase)} phase`
											: projectPermissions.canWorkOnTasks
												? "View all project tasks. Complete your assigned work and submit it for approval — tasks are not approved automatically."
												: "Manage and track project tasks. Each submission moves through Team Lead → Project Manager → SuperAdmin as required."}
									</CardDescription>
								</div>
								<div className="flex items-center gap-2 flex-wrap">
									<Select value={selectedPhase} onValueChange={(value) => openProjectSection("tasks", value)}>
										<SelectTrigger className="w-[200px]">
											<SelectValue placeholder="Filter by phase" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="all">All phases</SelectItem>
											{IMPLEMENTATION_PHASES.map((phase) => (
												<SelectItem key={phase.value} value={phase.value}>
													{phase.shortLabel}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
									{projectPermissions.canCreateTasks && (
										<Button
											onClick={() =>
												navigate(
													`${basePath}/${resolveProjectRouteId(project) || id}/add-task${
														selectedPhase !== "all" ? `?phase=${selectedPhase}` : ""
													}`,
												)
											}
										>
											<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
											Add Task
										</Button>
									)}
								</div>
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Task</TableHead>
										<TableHead>Assignee</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Priority</TableHead>
										<TableHead>Due Date</TableHead>
										<TableHead>Progress</TableHead>
										<TableHead>Approval</TableHead>
										<TableHead>Attachment</TableHead>
										{(projectPermissions.canManage ||
											projectPermissions.canApproveTasks ||
											projectPermissions.canWorkOnTasks) && <TableHead className="text-right">Actions</TableHead>}
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredTasks.length === 0 ? (
										<TableRow>
											<TableCell
												colSpan={
													projectPermissions.canManage ||
													projectPermissions.canApproveTasks ||
													projectPermissions.canWorkOnTasks
														? 9
														: 8
												}
												className="text-center text-muted-foreground py-8"
											>
												<div className="space-y-3">
													<Text>
														{selectedPhase !== "all"
															? `No tasks tagged for ${getPhaseLabel(selectedPhase)}`
															: "No tasks found for this project"}
													</Text>
													{milestones.length === 0 && projectPermissions.canManage && (
														<Button
															size="sm"
															variant="outline"
															onClick={handleInitializeWorkflow}
															disabled={isInitializingWorkflow}
														>
															Initialize implementation workflow
														</Button>
													)}
													{projectPermissions.canCreateTasks && (
														<Button
															size="sm"
															onClick={() =>
																navigate(
																	`${basePath}/${resolveProjectRouteId(project) || id}/add-task${
																		selectedPhase !== "all" ? `?phase=${selectedPhase}` : ""
																	}`,
																)
															}
														>
															Add first task
														</Button>
													)}
												</div>
											</TableCell>
										</TableRow>
									) : (
										filteredTasks.map((task) => {
											const isMyTask = staffDbId ? isTaskAssignee(task, staffDbId) : false;
											const canSubmitWork =
												projectPermissions.canWorkOnTasks &&
												isMyTask &&
												task.approvalStatus !== "pending_approval" &&
												task.approvalStatus !== "approved" &&
												task.status !== "cancelled";
											const canReviewThisTask = canReviewTaskAtStage(task, {
												projectRole: projectPermissions.role,
												isPmPortal: projectPermissions.isPmPortal,
												systemRole: staff?.role,
											});

											return (
												<TableRow key={task.id || task.dbId}>
													<TableCell className="font-medium">{task.title}</TableCell>
													<TableCell>{task.assigneeName || "Unassigned"}</TableCell>
													<TableCell>
														<Badge
															variant={
																task.status === "completed"
																	? "default"
																	: task.status === "overdue"
																		? "destructive"
																		: "secondary"
															}
														>
															{task.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
														</Badge>
													</TableCell>
													<TableCell>
														<Badge
															variant={
																task.priority === "urgent"
																	? "destructive"
																	: task.priority === "high"
																		? "secondary"
																		: "default"
															}
														>
															{task.priority?.replace(/\b\w/g, (l) => l.toUpperCase())}
														</Badge>
													</TableCell>
													<TableCell>{formatDate(task.dueDate)}</TableCell>
													<TableCell>
														<div className="flex items-center gap-2">
															<Progress value={task.progress || 0} className="w-20 h-2" />
															<span>{task.progress || 0}%</span>
														</div>
													</TableCell>
													<TableCell>
														<TaskApprovalStatus task={task} />
													</TableCell>
													<TableCell>
														<AttachmentTableCell
															fileData={task.attachmentData}
															fileName={task.attachmentName}
															viewerId={`task-${task.id || task.dbId}`}
															defaultName="task-attachment"
														/>
													</TableCell>
													{(projectPermissions.canManage ||
														projectPermissions.canApproveTasks ||
														projectPermissions.canWorkOnTasks) && (
														<TableCell className="text-right">
															<div className="flex justify-end gap-1 flex-wrap">
																{canSubmitWork && (
																	<Button
																		variant="default"
																		size="sm"
																		onClick={() => setSubmitTaskTarget(task)}
																		title="Submit completed work for approval"
																	>
																		<Icon icon="solar:check-circle-bold-duotone" size={14} className="mr-1" />
																		Submit Work
																	</Button>
																)}
																{task.approvalStatus === "pending_approval" && isMyTask && !canReviewThisTask && (
																	<Badge variant="secondary" className="text-xs">
																		Submitted — awaiting review
																	</Badge>
																)}
																{canReviewThisTask && (
																	<Button
																		variant="outline"
																		size="sm"
																		onClick={() => setReviewTaskTarget(task)}
																		title="Review task"
																	>
																		<Icon icon="solar:check-read-bold-duotone" size={14} className="mr-1" />
																		Review
																	</Button>
																)}
																{projectPermissions.canManage && (
																	<>
																		<Button
																			variant="ghost"
																			size="icon"
																			onClick={() => setEditTask(task)}
																			title="Edit task"
																		>
																			<Icon icon="solar:pen-bold-duotone" size={16} />
																		</Button>
																		<Button
																			variant="ghost"
																			size="icon"
																			onClick={() =>
																				setDeleteTarget({
																					kind: "task",
																					id: task.dbId || task.id!,
																					label: "Task",
																				})
																			}
																			title="Delete task"
																		>
																			<Icon
																				icon="solar:trash-bin-trash-bold-duotone"
																				size={16}
																				className="text-destructive"
																			/>
																		</Button>
																	</>
																)}
															</div>
														</TableCell>
													)}
												</TableRow>
											);
										})
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Deliverables Tab */}
				<TabsContent value="deliverables" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Deliverables Management</CardTitle>
									<CardDescription>Track project deliverables and approvals</CardDescription>
								</div>
								{projectPermissions.canCreateDeliverables && (
									<Button onClick={() => navigate(`${basePath}/${id}/add-deliverable`)}>
										<Icon icon="solar:document-add-bold-duotone" size={16} className="mr-2" />
										Add Deliverable
									</Button>
								)}
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Title</TableHead>
										<TableHead>Type</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Submitted By</TableHead>
										<TableHead>Submission Date</TableHead>
										<TableHead>Document</TableHead>
										<TableHead>Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{deliverables.length === 0 ? (
										<TableRow>
											<TableCell colSpan={7} className="text-center text-muted-foreground">
												No deliverables found
											</TableCell>
										</TableRow>
									) : (
										deliverables.map((deliverable) => (
											<TableRow key={deliverable.id || deliverable.dbId}>
												<TableCell className="font-medium">{deliverable.title}</TableCell>
												<TableCell>{deliverable.type}</TableCell>
												<TableCell>
													<Badge
														variant={
															deliverable.status === "approved"
																? "default"
																: deliverable.status === "rejected"
																	? "destructive"
																	: "secondary"
														}
													>
														{deliverable.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
													</Badge>
												</TableCell>
												<TableCell>{deliverable.submittedByName || "N/A"}</TableCell>
												<TableCell>{formatDate(deliverable.submissionDate)}</TableCell>
												<TableCell>
													<AttachmentTableCell
														fileData={deliverable.fileData}
														fileName={deliverable.fileName}
														viewerId={`deliverable-${deliverable.id || deliverable.dbId}`}
														defaultName="deliverable-document"
													/>
												</TableCell>
												<TableCell>
													<div className="flex flex-wrap gap-1">
														{projectPermissions.canApproveDeliverables &&
															(deliverable.status === "pending_review" || deliverable.status === "under_review") && (
																<Button
																	variant="outline"
																	size="sm"
																	onClick={() => setReviewDeliverableTarget(deliverable)}
																>
																	<Icon icon="solar:check-read-bold-duotone" size={14} className="mr-1" />
																	Review
																</Button>
															)}
														{(projectPermissions.canManage || projectPermissions.canCreateDeliverables) && (
															<>
																<Button variant="outline" size="sm" onClick={() => setEditDeliverable(deliverable)}>
																	<Icon icon="solar:pen-bold-duotone" size={14} className="mr-1" />
																	Edit
																</Button>
																{projectPermissions.canManage && (
																	<Button
																		variant="outline"
																		size="sm"
																		onClick={() =>
																			setDeleteTarget({
																				kind: "deliverable",
																				id: deliverable.dbId || deliverable.id!,
																				label: "Deliverable",
																			})
																		}
																	>
																		<Icon
																			icon="solar:trash-bin-trash-bold-duotone"
																			size={14}
																			className="mr-1 text-destructive"
																		/>
																		Delete
																	</Button>
																)}
															</>
														)}
													</div>
												</TableCell>
											</TableRow>
										))
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Financial Tab */}
				<TabsContent value="financial" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>
										{projectPermissions.canViewFullFinance ? "Financial & Cost Tracking" : "Expense Requests"}
									</CardTitle>
									<CardDescription>
										{projectPermissions.canViewFullFinance
											? "Budget vs actual expenses"
											: "Submit and track your expense requests. Project budget totals are hidden for your role."}
									</CardDescription>
								</div>
								{projectPermissions.canViewFullFinance && projectPermissions.canManage && (
									<Button onClick={() => navigate(`${basePath}/${id}/add-expense`)}>
										<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
										Add Expense
									</Button>
								)}
								{!projectPermissions.canViewFullFinance && projectPermissions.canRequestExpense && (
									<Button onClick={() => navigate(`${basePath}/${id}/add-expense`)}>
										<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
										Request Expense
									</Button>
								)}
							</div>
						</CardHeader>
						<CardContent>
							{metrics && projectPermissions.canViewFullFinance && (
								<div className="space-y-4">
									<div className="grid grid-cols-3 gap-4">
										<div className="p-4 rounded-lg bg-blue-500/100/10">
											<Text variant="body2" className="text-muted-foreground">
												Total Budget
											</Text>
											<Text className="text-2xl font-bold">{formatCurrency(metrics.financial.budget)}</Text>
										</div>
										<div className="p-4 rounded-lg bg-red-500/100/10">
											<Text variant="body2" className="text-muted-foreground">
												Total Spent
											</Text>
											<Text className="text-2xl font-bold text-red-600">
												{formatCurrency(metrics.financial.totalExpenses)}
											</Text>
										</div>
										<div className="p-4 rounded-lg bg-emerald-500/10">
											<Text variant="body2" className="text-muted-foreground">
												Remaining
											</Text>
											<Text className="text-2xl font-bold text-green-600">
												{formatCurrency(metrics.financial.budgetRemaining)}
											</Text>
										</div>
									</div>
									<Progress value={metrics.financial.budgetUtilization} className="h-4" />
									<Text variant="body2" className="text-center text-muted-foreground">
										{Math.round(metrics.financial.budgetUtilization)}% budget utilized
									</Text>
								</div>
							)}

							<div className={projectPermissions.canViewFullFinance ? "mt-6" : ""}>
								<CardTitle className="text-lg mb-4">
									{projectPermissions.canViewFullFinance ? "Recent Expenses" : "My Expense Requests"}
								</CardTitle>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Description</TableHead>
											<TableHead>Category</TableHead>
											<TableHead>Amount</TableHead>
											<TableHead>Date</TableHead>
											<TableHead>Status</TableHead>
											<TableHead>Receipt</TableHead>
											{projectPermissions.canManage && projectPermissions.canViewFullFinance && (
												<TableHead className="text-right">Actions</TableHead>
											)}
										</TableRow>
									</TableHeader>
									<TableBody>
										{visibleExpenses.length === 0 ? (
											<TableRow>
												<TableCell
													colSpan={projectPermissions.canManage && projectPermissions.canViewFullFinance ? 7 : 6}
													className="text-center text-muted-foreground"
												>
													No expenses found
												</TableCell>
											</TableRow>
										) : (
											visibleExpenses.slice(0, 10).map((expense) => (
												<TableRow key={expense.id || expense.dbId}>
													<TableCell>{expense.description}</TableCell>
													<TableCell>{expense.category}</TableCell>
													<TableCell>{formatCurrency(expense.amount || 0)}</TableCell>
													<TableCell>{formatDate(expense.expenseDate)}</TableCell>
													<TableCell>
														<Badge
															variant={
																expense.status === "approved"
																	? "default"
																	: expense.status === "rejected"
																		? "destructive"
																		: "secondary"
															}
														>
															{expense.status?.replace(/\b\w/g, (l) => l.toUpperCase())}
														</Badge>
													</TableCell>
													<TableCell>
														<AttachmentTableCell
															fileData={expense.receiptData}
															fileName={expense.receiptName}
															viewerId={`expense-${expense.id || expense.dbId}`}
															defaultName="expense-receipt"
														/>
													</TableCell>
													{projectPermissions.canManage && projectPermissions.canViewFullFinance && (
														<TableCell className="text-right">
															<div className="flex justify-end gap-1">
																<Button
																	variant="ghost"
																	size="icon"
																	onClick={() => setEditExpense(expense)}
																	title="Edit expense"
																>
																	<Icon icon="solar:pen-bold-duotone" size={16} />
																</Button>
																<Button
																	variant="ghost"
																	size="icon"
																	onClick={() =>
																		setDeleteTarget({
																			kind: "expense",
																			id: expense.dbId || expense.id!,
																			label: "Expense",
																		})
																	}
																	title="Delete expense"
																>
																	<Icon
																		icon="solar:trash-bin-trash-bold-duotone"
																		size={16}
																		className="text-destructive"
																	/>
																</Button>
															</div>
														</TableCell>
													)}
												</TableRow>
											))
										)}
									</TableBody>
								</Table>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Resources Tab */}
				<TabsContent value="resources" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between gap-3">
								<div>
									<CardTitle>Resource Utilization</CardTitle>
									<CardDescription>
										Project manager and team members with their roles on this implementation
										{teamMembers.length > 0 ? ` • ${teamMembers.length} assigned` : ""}
									</CardDescription>
								</div>
								<div className="flex items-center gap-2">
									{projectPermissions.canManage && (
										<Button variant="outline" size="sm" onClick={() => setAssignUsersDialogOpen(true)}>
											<Icon icon="solar:users-group-two-rounded-bold-duotone" size={16} className="mr-2" />
											Assign Users
										</Button>
									)}
									{projectPermissions.canCreateTeamMembers && (
										<Button variant="outline" size="sm" onClick={() => setCreateUserDialogOpen(true)}>
											<Icon icon="solar:user-plus-rounded-bold-duotone" size={16} className="mr-2" />
											{projectPermissions.isPmPortal ? "Create Team Lead" : "Create Team User"}
										</Button>
									)}
									<Button
										variant="ghost"
										size="sm"
										onClick={() => {
											const projectDbId = resolveProjectDbId(project);
											if (projectDbId) loadTeamMembers(projectDbId);
										}}
										disabled={isLoadingTeamMembers || !resolveProjectDbId(project)}
									>
										<Icon
											icon="solar:refresh-bold-duotone"
											size={16}
											className={isLoadingTeamMembers ? "animate-spin" : ""}
										/>
									</Button>
								</div>
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Name</TableHead>
										<TableHead>Email</TableHead>
										<TableHead>Project Role</TableHead>
										<TableHead>Position</TableHead>
										<TableHead>Department</TableHead>
										<TableHead>Tasks Assigned</TableHead>
										<TableHead>Status</TableHead>
										{projectPermissions.canManage && <TableHead className="text-right">Actions</TableHead>}
									</TableRow>
								</TableHeader>
								<TableBody>
									{isLoadingTeamMembers ? (
										<TableRow>
											<TableCell
												colSpan={projectPermissions.canManage ? 8 : 7}
												className="text-center text-muted-foreground py-8"
											>
												<Icon icon="solar:loading-circle-bold-duotone" className="inline animate-spin mr-2" size={18} />
												Loading project team resources...
											</TableCell>
										</TableRow>
									) : teamMembers.length === 0 ? (
										<TableRow>
											<TableCell
												colSpan={projectPermissions.canManage ? 8 : 7}
												className="text-center text-muted-foreground"
											>
												No project team members assigned yet. Assign existing users, create a team user, or ask your
												project manager to add you.
											</TableCell>
										</TableRow>
									) : (
										teamMembers.map((member) => {
											const assignedTasks = tasks.filter(
												(t) => t.assigneeId === member.id || t.assigneeId === member.dbId,
											).length;
											return (
												<TableRow key={`${member.id}-${member.projectRole}`}>
													<TableCell className="font-medium">
														{member.firstName} {member.lastName}
													</TableCell>
													<TableCell className="text-muted-foreground">{member.email || "—"}</TableCell>
													<TableCell>
														<Badge variant={member.projectRole === "project_manager" ? "default" : "outline"}>
															{formatProjectRole(member.projectRole)}
														</Badge>
													</TableCell>
													<TableCell>{member.position || "N/A"}</TableCell>
													<TableCell>{member.department || "N/A"}</TableCell>
													<TableCell>{assignedTasks}</TableCell>
													<TableCell>
														<Badge
															variant={
																member.assignmentStatus === "active"
																	? "default"
																	: member.assignmentStatus === "legacy"
																		? "secondary"
																		: "outline"
															}
														>
															{member.assignmentStatus === "legacy" ? "legacy" : member.assignmentStatus || "active"}
														</Badge>
													</TableCell>
													{projectPermissions.canManage && (
														<TableCell className="text-right">
															<div className="flex justify-end gap-1">
																{(member.id || member.dbId) && (
																	<Button
																		variant="ghost"
																		size="icon"
																		onClick={() => setEditResource(member)}
																		title="Edit team member"
																	>
																		<Icon icon="solar:pen-bold-duotone" size={16} />
																	</Button>
																)}
																{member.assignmentId && (
																	<Button
																		variant="ghost"
																		size="icon"
																		onClick={() =>
																			setDeleteTarget({
																				kind: "resource",
																				id: member.assignmentId!,
																				label: "Team member",
																			})
																		}
																		title="Remove from project"
																	>
																		<Icon
																			icon="solar:trash-bin-trash-bold-duotone"
																			size={16}
																			className="text-destructive"
																		/>
																	</Button>
																)}
															</div>
														</TableCell>
													)}
												</TableRow>
											);
										})
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Risks & Issues Tab */}
				<TabsContent value="risks" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Risks & Issues Register</CardTitle>
									<CardDescription>
										Team leads and contributors can log risks. Project managers and SuperAdmin evaluate status. Viewers
										can comment on each item.
									</CardDescription>
								</div>
								{projectPermissions.canCreateRisks && (
									<Button onClick={() => navigate(`${basePath}/${id}/add-risk`)}>
										<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
										Add Risk/Issue
									</Button>
								)}
							</div>
						</CardHeader>
						<CardContent>
							{risks.length === 0 ? (
								<div className="text-center py-12 text-muted-foreground">
									<Icon icon="solar:shield-warning-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
									<Text>No risks or issues recorded yet.</Text>
									<Text variant="body2" className="mt-2">
										Click "Add Risk/Issue" to record a new risk or issue.
									</Text>
								</div>
							) : (
								<div className="space-y-4">
									{risks.map((risk) => {
										const displayPriority = risk.priority || risk.severity || "medium";
										const mitigationText = risk.mitigationStrategy || risk.resolution;
										return (
											<div
												key={`${risk.itemType}-${risk.dbId || risk.id}`}
												className={`p-4 rounded-lg border-2 ${
													displayPriority === "critical" || displayPriority === "high" || displayPriority === "urgent"
														? "border-red-500/40 bg-red-500/100/10"
														: displayPriority === "medium"
															? "border-amber-500/40 bg-amber-500/100/10"
															: "border-blue-500/40 bg-blue-500/100/10"
												}`}
											>
												<div className="flex items-start justify-between gap-3">
													<div className="flex-1">
														<div className="flex items-center gap-2 mb-2 flex-wrap">
															<Icon
																icon={
																	risk.itemType === "risk"
																		? "solar:danger-triangle-bold-duotone"
																		: "solar:info-circle-bold-duotone"
																}
																size={20}
																className={
																	displayPriority === "critical" ||
																	displayPriority === "high" ||
																	displayPriority === "urgent"
																		? "text-red-600"
																		: "text-yellow-600"
																}
															/>
															<Text className="font-semibold">{risk.title}</Text>
															<Badge
																variant={
																	displayPriority === "critical" || displayPriority === "urgent"
																		? "destructive"
																		: displayPriority === "high"
																			? "secondary"
																			: "default"
																}
															>
																{displayPriority?.replace(/\b\w/g, (l) => l.toUpperCase())}
															</Badge>
															<Badge variant="outline">{risk.itemType === "risk" ? "Risk" : "Issue"}</Badge>
														</div>
														<Text variant="body2" className="text-muted-foreground mb-2">
															{risk.description}
														</Text>
														{mitigationText && (
															<Text variant="body2" className="font-medium">
																{risk.itemType === "risk" ? "Mitigation" : "Resolution"}: {mitigationText}
															</Text>
														)}
														<Text variant="body2" className="text-muted-foreground mt-2">
															Status: {risk.status?.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())}
														</Text>
														{risk.dbId && (
															<RiskIssueComments
																itemType={risk.itemType}
																itemId={risk.dbId}
																projectId={resolveProjectDbId(project)}
																canComment={projectPermissions.canCommentOnRisks}
															/>
														)}
													</div>
													{projectPermissions.canEvaluateRisks && (
														<div className="flex gap-1 shrink-0">
															<Button variant="outline" size="sm" onClick={() => setEditRiskIssue(risk)}>
																<Icon icon="solar:check-read-bold-duotone" size={14} className="mr-1" />
																Evaluate
															</Button>
															<Button
																variant="outline"
																size="sm"
																onClick={() =>
																	setDeleteTarget({
																		kind: risk.itemType,
																		id: risk.dbId!,
																		label: risk.itemType === "risk" ? "Risk" : "Issue",
																	})
																}
															>
																<Icon
																	icon="solar:trash-bin-trash-bold-duotone"
																	size={14}
																	className="mr-1 text-destructive"
																/>
																Delete
															</Button>
														</div>
													)}
												</div>
											</div>
										);
									})}
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				{/* Quality & Compliance Tab */}
				<TabsContent value="quality" className="space-y-6">
					<Card>
						<CardHeader>
							<CardTitle>Quality & Compliance</CardTitle>
							<CardDescription>Quality checklist, ESIA, and compliance tracking</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="p-4 rounded-lg border">
									<div className="flex items-center justify-between mb-4">
										<Text className="font-semibold">Quality Checklist</Text>
										<Badge variant="default">In Progress</Badge>
									</div>
									<div className="space-y-2">
										<div className="flex items-center gap-2">
											<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
											<Text>Technical specifications reviewed</Text>
										</div>
										<div className="flex items-center gap-2">
											<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
											<Text>Design documents approved</Text>
										</div>
										<div className="flex items-center gap-2">
											<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-yellow-600" />
											<Text>ESIA compliance review pending</Text>
										</div>
										<div className="flex items-center gap-2">
											<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-yellow-600" />
											<Text>Safety standards verification</Text>
										</div>
									</div>
								</div>
								<div className="p-4 rounded-lg border">
									<div className="flex items-center justify-between mb-4">
										<Text className="font-semibold">ESIA Compliance</Text>
										<Badge variant="default">Compliant</Badge>
									</div>
									<Text variant="body2" className="text-muted-foreground">
										Environmental and Social Impact Assessment requirements met. All documentation submitted and
										approved.
									</Text>
								</div>
								<div className="p-4 rounded-lg border">
									<div className="flex items-center justify-between mb-4">
										<Text className="font-semibold">NCR Tracking</Text>
										<Badge variant="destructive">1 Open</Badge>
									</div>
									<div className="space-y-2">
										<div className="p-2 rounded bg-red-500/100/10 border border-red-500/40">
											<Text className="font-medium text-sm">NCR-001: Design deviation identified</Text>
											<Text variant="body2" className="text-muted-foreground">
												Requires corrective action
											</Text>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Transport & Logistics Tab */}
				<TabsContent value="transport" className="space-y-6">
					<Card>
						<CardHeader>
							<CardTitle>Transport & Logistics</CardTitle>
							<CardDescription>Trips, vehicles, and fuel consumption linked to this project</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-3 gap-4 mb-6">
								<div className="p-4 rounded-lg bg-blue-500/100/10">
									<Text variant="body2" className="text-muted-foreground">
										Total Trips
									</Text>
									<Text className="text-2xl font-bold">12</Text>
								</div>
								<div className="p-4 rounded-lg bg-emerald-500/10">
									<Text variant="body2" className="text-muted-foreground">
										Vehicles Used
									</Text>
									<Text className="text-2xl font-bold">3</Text>
								</div>
								<div className="p-4 rounded-lg bg-purple-50">
									<Text variant="body2" className="text-muted-foreground">
										Fuel Cost
									</Text>
									<Text className="text-2xl font-bold">{formatCurrency(45000)}</Text>
								</div>
							</div>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Trip Date</TableHead>
										<TableHead>Vehicle</TableHead>
										<TableHead>Purpose</TableHead>
										<TableHead>Fuel Cost</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									<TableRow>
										<TableCell>{formatDate(new Date().toISOString())}</TableCell>
										<TableCell>Vehicle-001</TableCell>
										<TableCell>Field Survey</TableCell>
										<TableCell>{formatCurrency(3500)}</TableCell>
										<TableCell>
											<Badge variant="default">Completed</Badge>
										</TableCell>
									</TableRow>
									<TableRow>
										<TableCell>{formatDate(new Date().toISOString())}</TableCell>
										<TableCell>Vehicle-002</TableCell>
										<TableCell>Site Visit</TableCell>
										<TableCell>{formatCurrency(2800)}</TableCell>
										<TableCell>
											<Badge variant="default">Completed</Badge>
										</TableCell>
									</TableRow>
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Reports Tab */}
				<TabsContent value="reports" className="space-y-6">
					{/* Report Type Tabs */}
					<Tabs value={reportsTab} onValueChange={setReportsTab} className="w-full">
						<TabsList className="grid w-full grid-cols-4">
							<TabsTrigger value="work-reports">Work Reports ({workReports.length})</TabsTrigger>
							<TabsTrigger value="deliverable-reports">
								Deliverable Reports ({deliverables.filter((d) => d.category === "Report").length})
							</TabsTrigger>
							<TabsTrigger value="field-reports">Field Reports ({fieldReports.length})</TabsTrigger>
							<TabsTrigger value="project-reports">Project Performance</TabsTrigger>
						</TabsList>

						{/* Work Reports Tab */}
						<TabsContent value="work-reports" className="mt-4">
							<Card>
								<CardHeader>
									<CardTitle>Employee Work Reports</CardTitle>
									<CardDescription>
										Review work reports submitted by employees assigned to this project ({project?.name || "Project"})
									</CardDescription>
								</CardHeader>
								<CardContent>
									{workReports.length === 0 ? (
										<div className="text-center py-12 text-muted-foreground">
											<Icon icon="solar:document-text-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
											<Text>No work reports found for this project.</Text>
											<Text variant="body2" className="mt-2">
												Employees can submit work reports from their control panel.
											</Text>
										</div>
									) : (
										<div className="space-y-4">
											{workReports.map((report) => {
												const taskNames = getTaskNamesFromReport(report);
												const completedTasks = tasks.filter((t) =>
													taskNames.some((name) => t.title?.toLowerCase().includes(name.toLowerCase())),
												);

												return (
													<div key={report.id || report.dbId} className="p-4 rounded-lg border">
														<div className="flex items-start justify-between mb-4">
															<div className="flex-1">
																<div className="flex items-center gap-2 mb-2">
																	<Text className="font-semibold text-lg">{report.reportId || report.id}</Text>
																	<Badge
																		variant={
																			report.status === "approved"
																				? "default"
																				: report.status === "reviewed"
																					? "secondary"
																					: report.status === "submitted"
																						? "outline"
																						: "secondary"
																		}
																	>
																		{report.status?.replace(/\b\w/g, (l) => l.toUpperCase())}
																	</Badge>
																	<Badge variant="outline">
																		{report.reportType?.replace(/\b\w/g, (l) => l.toUpperCase())}
																	</Badge>
																</div>
																<div className="grid grid-cols-2 gap-4 mb-3">
																	<div>
																		<Text variant="body2" className="text-muted-foreground">
																			Employee
																		</Text>
																		<Text className="font-medium">{report.staffName || "N/A"}</Text>
																	</div>
																	<div>
																		<Text variant="body2" className="text-muted-foreground">
																			Report Date
																		</Text>
																		<Text className="font-medium">{formatDate(report.reportDate)}</Text>
																	</div>
																	{report.periodStart && report.periodEnd && (
																		<div>
																			<Text variant="body2" className="text-muted-foreground">
																				Period
																			</Text>
																			<Text className="font-medium">
																				{formatDate(report.periodStart)} - {formatDate(report.periodEnd)}
																			</Text>
																		</div>
																	)}
																	{report.reviewedByName && (
																		<div>
																			<Text variant="body2" className="text-muted-foreground">
																				Reviewed By
																			</Text>
																			<Text className="font-medium">{report.reviewedByName}</Text>
																			{report.reviewDate && (
																				<Text variant="body2" className="text-xs text-muted-foreground">
																					on {formatDate(report.reviewDate)}
																				</Text>
																			)}
																		</div>
																	)}
																</div>
															</div>
															{report.status === "submitted" && (
																<div className="flex gap-2">
																	<Button
																		variant="outline"
																		size="sm"
																		onClick={() => {
																			setSelectedReport(report);
																			setReviewDialogOpen(true);
																		}}
																	>
																		<Icon icon="solar:eye-bold-duotone" size={16} className="mr-2" />
																		Review
																	</Button>
																</div>
															)}
														</div>

														<div className="space-y-3">
															<div>
																<Text variant="body2" className="font-semibold mb-1">
																	Progress Summary
																</Text>
																<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																	{report.progressSummary}
																</Text>
															</div>

															{taskNames.length > 0 && (
																<div>
																	<Text variant="body2" className="font-semibold mb-2">
																		Tasks Mentioned
																	</Text>
																	<div className="space-y-2">
																		{report.tasksCompleted && report.tasksCompleted.length > 0 && (
																			<div>
																				<Text variant="body2" className="text-green-600 font-medium mb-1">
																					✓ Completed Tasks:
																				</Text>
																				<ul className="list-disc list-inside ml-2 space-y-1">
																					{report.tasksCompleted.map((taskName, idx) => {
																						const matchingTask = completedTasks.find((t) =>
																							t.title?.toLowerCase().includes(taskName.toLowerCase()),
																						);
																						return (
																							<li key={idx} className="text-sm text-muted-foreground">
																								{taskName}
																								{matchingTask && (
																									<Badge variant="outline" className="ml-2 text-xs">
																										Task: {matchingTask.title}
																									</Badge>
																								)}
																							</li>
																						);
																					})}
																				</ul>
																			</div>
																		)}
																		{report.tasksInProgress && report.tasksInProgress.length > 0 && (
																			<div>
																				<Text variant="body2" className="text-blue-600 font-medium mb-1">
																					⟳ In Progress Tasks:
																				</Text>
																				<ul className="list-disc list-inside ml-2 space-y-1">
																					{report.tasksInProgress.map((taskName, idx) => {
																						const matchingTask = tasks.find(
																							(t) =>
																								t.status === "in_progress" &&
																								t.title?.toLowerCase().includes(taskName.toLowerCase()),
																						);
																						return (
																							<li key={idx} className="text-sm text-muted-foreground">
																								{taskName}
																								{matchingTask && (
																									<Badge variant="outline" className="ml-2 text-xs">
																										Task: {matchingTask.title}
																									</Badge>
																								)}
																							</li>
																						);
																					})}
																				</ul>
																			</div>
																		)}
																	</div>
																</div>
															)}

															{report.challenges && (
																<div>
																	<Text variant="body2" className="font-semibold mb-1">
																		Challenges
																	</Text>
																	<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																		{report.challenges}
																	</Text>
																</div>
															)}

															{report.recommendations && (
																<div>
																	<Text variant="body2" className="font-semibold mb-1">
																		Recommendations
																	</Text>
																	<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																		{report.recommendations}
																	</Text>
																</div>
															)}

															{report.nextSteps && (
																<div>
																	<Text variant="body2" className="font-semibold mb-1">
																		Next Steps
																	</Text>
																	<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																		{report.nextSteps}
																	</Text>
																</div>
															)}

															{report.notes && (
																<div className="p-3 rounded bg-amber-500/100/10 border border-amber-500/40">
																	<Text variant="body2" className="font-semibold mb-1">
																		Review Notes
																	</Text>
																	<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																		{report.notes}
																	</Text>
																</div>
															)}
														</div>
													</div>
												);
											})}
										</div>
									)}
								</CardContent>
							</Card>
						</TabsContent>

						{/* Deliverable Reports Tab */}
						<TabsContent value="deliverable-reports" className="mt-4">
							<Card>
								<CardHeader>
									<CardTitle>Deliverable Reports</CardTitle>
									<CardDescription>
										View all deliverable reports submitted for this project ({project?.name || "Project"})
									</CardDescription>
								</CardHeader>
								<CardContent>
									{deliverables.filter((d) => d.category === "Report").length === 0 ? (
										<div className="text-center py-12 text-muted-foreground">
											<Icon icon="solar:document-text-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
											<Text>No deliverable reports found for this project.</Text>
										</div>
									) : (
										<Table>
											<TableHeader>
												<TableRow>
													<TableHead>Report Title</TableHead>
													<TableHead>Type</TableHead>
													<TableHead>Submitted By</TableHead>
													<TableHead>Submission Date</TableHead>
													<TableHead>Status</TableHead>
													<TableHead>Actions</TableHead>
												</TableRow>
											</TableHeader>
											<TableBody>
												{deliverables
													.filter((d) => d.category === "Report")
													.map((deliverable) => (
														<TableRow key={deliverable.id || deliverable.dbId}>
															<TableCell className="font-medium">{deliverable.title}</TableCell>
															<TableCell>{deliverable.type}</TableCell>
															<TableCell>{deliverable.submittedByName || "N/A"}</TableCell>
															<TableCell>{formatDate(deliverable.submissionDate)}</TableCell>
															<TableCell>
																<Badge
																	variant={
																		deliverable.status === "approved"
																			? "default"
																			: deliverable.status === "rejected"
																				? "destructive"
																				: "secondary"
																	}
																>
																	{deliverable.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
																</Badge>
															</TableCell>
															<TableCell>
																<Button variant="outline" size="sm">
																	<Icon icon="solar:eye-bold-duotone" size={14} className="mr-1" />
																	View
																</Button>
															</TableCell>
														</TableRow>
													))}
											</TableBody>
										</Table>
									)}
								</CardContent>
							</Card>
						</TabsContent>

						{/* Field Reports Tab */}
						<TabsContent value="field-reports" className="mt-4">
							<Card>
								<CardHeader>
									<CardTitle>Field Reports</CardTitle>
									<CardDescription>
										View field reports submitted for this project ({project?.name || "Project"})
									</CardDescription>
								</CardHeader>
								<CardContent>
									{fieldReports.length === 0 ? (
										<div className="text-center py-12 text-muted-foreground">
											<Icon icon="solar:map-point-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
											<Text>No field reports found for this project.</Text>
											<Text variant="body2" className="mt-2">
												Field reports can be submitted from the employee control panel.
											</Text>
										</div>
									) : (
										<div className="space-y-4">
											{fieldReports.map((report: any) => (
												<div key={report.id || report.dbId} className="p-4 rounded-lg border">
													<div className="flex items-start justify-between mb-3">
														<div className="flex-1">
															<div className="flex items-center gap-2 mb-2">
																<Text className="font-semibold text-lg">
																	{report.reportId || report.id || "Field Report"}
																</Text>
																<Badge
																	variant={
																		report.status === "approved"
																			? "default"
																			: report.status === "reviewed"
																				? "secondary"
																				: report.status === "submitted"
																					? "outline"
																					: "secondary"
																	}
																>
																	{report.status?.replace(/\b\w/g, (l) => l.toUpperCase())}
																</Badge>
															</div>
															<div className="grid grid-cols-2 gap-4 mb-3">
																<div>
																	<Text variant="body2" className="text-muted-foreground">
																		Submitted By
																	</Text>
																	<Text className="font-medium">
																		{report.staffName || report.submittedByName || "N/A"}
																	</Text>
																</div>
																<div>
																	<Text variant="body2" className="text-muted-foreground">
																		Report Date
																	</Text>
																	<Text className="font-medium">{formatDate(report.reportDate)}</Text>
																	{report.reportTime && (
																		<Text variant="body2" className="text-xs text-muted-foreground">
																			{report.reportTime}
																		</Text>
																	)}
																</div>
																<div>
																	<Text variant="body2" className="text-muted-foreground">
																		Site Location
																	</Text>
																	<Text className="font-medium">{report.siteLocation || "N/A"}</Text>
																</div>
																{report.reviewedByName && (
																	<div>
																		<Text variant="body2" className="text-muted-foreground">
																			Reviewed By
																		</Text>
																		<Text className="font-medium">{report.reviewedByName}</Text>
																		{report.reviewDate && (
																			<Text variant="body2" className="text-xs text-muted-foreground">
																				on {formatDate(report.reviewDate)}
																			</Text>
																		)}
																	</div>
																)}
															</div>
														</div>
													</div>
													<div className="space-y-3">
														{report.workPerformed && (
															<div>
																<Text variant="body2" className="font-semibold mb-1">
																	Work Performed
																</Text>
																<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																	{report.workPerformed}
																</Text>
															</div>
														)}
														{report.observations && (
															<div>
																<Text variant="body2" className="font-semibold mb-1">
																	Observations
																</Text>
																<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																	{report.observations}
																</Text>
															</div>
														)}
														{report.issuesEncountered && (
															<div>
																<Text variant="body2" className="font-semibold mb-1 text-red-600">
																	Issues Encountered
																</Text>
																<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																	{report.issuesEncountered}
																</Text>
															</div>
														)}
														{report.recommendations && (
															<div>
																<Text variant="body2" className="font-semibold mb-1">
																	Recommendations
																</Text>
																<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																	{report.recommendations}
																</Text>
															</div>
														)}
														{(report.weatherConditions || report.siteConditions) && (
															<div className="grid grid-cols-2 gap-4">
																{report.weatherConditions && (
																	<div>
																		<Text variant="body2" className="font-semibold mb-1">
																			Weather Conditions
																		</Text>
																		<Text variant="body2" className="text-muted-foreground">
																			{report.weatherConditions}
																		</Text>
																	</div>
																)}
																{report.siteConditions && (
																	<div>
																		<Text variant="body2" className="font-semibold mb-1">
																			Site Conditions
																		</Text>
																		<Text variant="body2" className="text-muted-foreground">
																			{report.siteConditions}
																		</Text>
																	</div>
																)}
															</div>
														)}
														{report.notes && (
															<div className="p-3 rounded bg-amber-500/100/10 border border-amber-500/40">
																<Text variant="body2" className="font-semibold mb-1">
																	Review Notes
																</Text>
																<Text variant="body2" className="text-muted-foreground whitespace-pre-wrap">
																	{report.notes}
																</Text>
															</div>
														)}
													</div>
												</div>
											))}
										</div>
									)}
								</CardContent>
							</Card>
						</TabsContent>

						{/* Project Performance Reports Tab */}
						<TabsContent value="project-reports" className="mt-4">
							<Card>
								<CardHeader>
									<CardTitle>Project Performance Reports</CardTitle>
									<CardDescription>
										Comprehensive performance analysis and metrics for this project ({project?.name || "Project"})
									</CardDescription>
								</CardHeader>
								<CardContent>
									{loadingReports ? (
										<div className="text-center py-12">
											<Icon
												icon="solar:loading-circle-bold-duotone"
												size={32}
												className="animate-spin text-primary mx-auto mb-2"
											/>
											<Text>Loading project reports...</Text>
										</div>
									) : projectReports?.implementation ||
										projectReports?.performance ||
										projectReports?.metrics ||
										projectReports?.stats ? (
										<div className="space-y-6">
											{projectReports.implementation && (
												<div className="space-y-6">
													<div>
														<Text className="text-lg font-semibold mb-4">Project Overview</Text>
														<div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-lg border bg-slate-50">
															<div>
																<Text variant="body2" className="text-muted-foreground">
																	Project
																</Text>
																<Text className="font-medium">{projectReports.implementation.project.name}</Text>
																<Text variant="body2" className="text-muted-foreground mt-2">
																	Client
																</Text>
																<Text>{projectReports.implementation.project.client || "N/A"}</Text>
																<Text variant="body2" className="text-muted-foreground mt-2">
																	Department
																</Text>
																<Text>{projectReports.implementation.project.department || "N/A"}</Text>
																<Text variant="body2" className="text-muted-foreground mt-2">
																	Manager
																</Text>
																<Text>{projectReports.implementation.project.manager || "N/A"}</Text>
															</div>
															<div>
																<Text variant="body2" className="text-muted-foreground">
																	Status
																</Text>
																<Badge variant="outline">
																	{formatReportLabel(projectReports.implementation.project.status)}
																</Badge>
																<Text variant="body2" className="text-muted-foreground mt-2">
																	Timeline
																</Text>
																<Text>
																	{formatDate(projectReports.implementation.project.startDate)} -{" "}
																	{formatDate(projectReports.implementation.project.endDate)}
																</Text>
																<Text variant="body2" className="text-muted-foreground mt-2">
																	Progress
																</Text>
																<Text>{projectReports.implementation.project.progress || 0}%</Text>
																<Text variant="body2" className="text-muted-foreground mt-2">
																	Budget
																</Text>
																<Text>
																	{formatCurrency(projectReports.implementation.project.spent || 0)} /{" "}
																	{formatCurrency(projectReports.implementation.project.budget || 0)}
																</Text>
															</div>
															{projectReports.implementation.project.description && (
																<div className="md:col-span-2">
																	<Text variant="body2" className="text-muted-foreground">
																		Description
																	</Text>
																	<Text variant="body2">{projectReports.implementation.project.description}</Text>
																</div>
															)}
														</div>
													</div>

													{projectReports.implementation.implementation && (
														<div>
															<Text className="text-lg font-semibold mb-4">Implementation Details</Text>
															<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
																<div className="p-4 rounded-lg border">
																	<Text variant="body2" className="text-muted-foreground">
																		Implementation ID
																	</Text>
																	<Text className="font-medium">{projectReports.implementation.implementation.id}</Text>
																</div>
																<div className="p-4 rounded-lg border">
																	<Text variant="body2" className="text-muted-foreground">
																		Status
																	</Text>
																	<Text className="font-medium">
																		{formatReportLabel(projectReports.implementation.implementation.status)}
																	</Text>
																</div>
																<div className="p-4 rounded-lg border">
																	<Text variant="body2" className="text-muted-foreground">
																		Progress
																	</Text>
																	<Text className="font-medium">
																		{projectReports.implementation.implementation.progress || 0}%
																	</Text>
																</div>
															</div>
														</div>
													)}

													<div>
														<Text className="text-lg font-semibold mb-4">Implementation Summary</Text>
														<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
															<div className="p-4 rounded-lg bg-blue-500/100/10 border border-blue-500/20">
																<Text variant="body2" className="text-muted-foreground">
																	Team Members
																</Text>
																<Text className="text-xl font-bold">{projectReports.implementation.team.length}</Text>
															</div>
															<div className="p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
																<Text variant="body2" className="text-muted-foreground">
																	Tasks
																</Text>
																<Text className="text-xl font-bold">{projectReports.implementation.tasks.length}</Text>
															</div>
															<div className="p-4 rounded-lg bg-purple-50 border border-purple-100">
																<Text variant="body2" className="text-muted-foreground">
																	Deliverables
																</Text>
																<Text className="text-xl font-bold">
																	{projectReports.implementation.deliverables.length}
																</Text>
															</div>
															<div className="p-4 rounded-lg bg-orange-500/100/10 border border-orange-500/20">
																<Text variant="body2" className="text-muted-foreground">
																	Expenses
																</Text>
																<Text className="text-xl font-bold">
																	{projectReports.implementation.expenses.length}
																</Text>
															</div>
															<div className="p-4 rounded-lg bg-red-500/100/10 border border-red-500/20">
																<Text variant="body2" className="text-muted-foreground">
																	Risks
																</Text>
																<Text className="text-xl font-bold">{projectReports.implementation.risks.length}</Text>
															</div>
															<div className="p-4 rounded-lg bg-amber-500/100/10 border border-amber-500/20">
																<Text variant="body2" className="text-muted-foreground">
																	Issues
																</Text>
																<Text className="text-xl font-bold">{projectReports.implementation.issues.length}</Text>
															</div>
															<div className="p-4 rounded-lg bg-slate-50 border">
																<Text variant="body2" className="text-muted-foreground">
																	Work Reports
																</Text>
																<Text className="text-xl font-bold">
																	{projectReports.implementation.workReports.length}
																</Text>
															</div>
															<div className="p-4 rounded-lg bg-slate-50 border">
																<Text variant="body2" className="text-muted-foreground">
																	Field Reports
																</Text>
																<Text className="text-xl font-bold">
																	{projectReports.implementation.fieldReports.length}
																</Text>
															</div>
														</div>
													</div>

													{projectReports.implementation.team.length > 0 && (
														<div>
															<Text className="text-lg font-semibold mb-4">Project Team</Text>
															<Table>
																<TableHeader>
																	<TableRow>
																		<TableHead>Name</TableHead>
																		<TableHead>Role</TableHead>
																		<TableHead>Email</TableHead>
																		<TableHead>Status</TableHead>
																	</TableRow>
																</TableHeader>
																<TableBody>
																	{projectReports.implementation.team.map(
																		(member: ImplementationReport["team"][number], idx: number) => (
																			<TableRow key={`${member.email}-${idx}`}>
																				<TableCell>{member.name || "N/A"}</TableCell>
																				<TableCell>{formatReportLabel(member.role)}</TableCell>
																				<TableCell>{member.email || "N/A"}</TableCell>
																				<TableCell>{formatReportLabel(member.status)}</TableCell>
																			</TableRow>
																		),
																	)}
																</TableBody>
															</Table>
														</div>
													)}
												</div>
											)}

											{/* Performance Metrics */}
											{projectReports.performance && (
												<div>
													<Text className="text-lg font-semibold mb-4">Performance Overview</Text>
													<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
														<Card>
															<CardHeader className="pb-2">
																<CardTitle className="text-sm">On-Time Delivery</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold">
																	{projectReports.performance.onTimeDelivery || 0}%
																</div>
															</CardContent>
														</Card>
														<Card>
															<CardHeader className="pb-2">
																<CardTitle className="text-sm">Quality Score</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold">
																	{projectReports.performance.qualityScore || 0}%
																</div>
															</CardContent>
														</Card>
														<Card>
															<CardHeader className="pb-2">
																<CardTitle className="text-sm">Budget Efficiency</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold">
																	{projectReports.performance.budgetEfficiency || 0}%
																</div>
															</CardContent>
														</Card>
														<Card>
															<CardHeader className="pb-2">
																<CardTitle className="text-sm">Average Completion</CardTitle>
															</CardHeader>
															<CardContent>
																<div className="text-2xl font-bold">
																	{projectReports.performance.averageCompletion || 0}%
																</div>
															</CardContent>
														</Card>
													</div>
													{projectReports.performance.metrics && (
														<div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
															<div className="p-4 rounded-lg bg-blue-500/100/10">
																<Text variant="body2" className="text-muted-foreground">
																	Tasks
																</Text>
																<Text className="text-xl font-bold">
																	{projectReports.performance.metrics.completedTasks || 0} /{" "}
																	{projectReports.performance.metrics.totalTasks || 0}
																</Text>
															</div>
															<div className="p-4 rounded-lg bg-emerald-500/10">
																<Text variant="body2" className="text-muted-foreground">
																	Deliverables
																</Text>
																<Text className="text-xl font-bold">
																	{projectReports.performance.metrics.approvedDeliverables || 0} /{" "}
																	{projectReports.performance.metrics.totalDeliverables || 0}
																</Text>
															</div>
															<div className="p-4 rounded-lg bg-purple-50">
																<Text variant="body2" className="text-muted-foreground">
																	Budget
																</Text>
																<Text className="text-xl font-bold">
																	{formatCurrency(projectReports.performance.metrics.totalSpent || 0)} /{" "}
																	{formatCurrency(projectReports.performance.metrics.totalBudget || 0)}
																</Text>
															</div>
														</div>
													)}
												</div>
											)}

											{/* Metrics Report */}
											{projectReports.metrics && projectReports.metrics.metrics && (
												<div>
													<Text className="text-lg font-semibold mb-4">Time, Cost & Quality Metrics</Text>
													<Table>
														<TableHeader>
															<TableRow>
																<TableHead>Metric</TableHead>
																<TableHead>Target</TableHead>
																<TableHead>Actual</TableHead>
																<TableHead>Variance</TableHead>
																<TableHead>Status</TableHead>
															</TableRow>
														</TableHeader>
														<TableBody>
															{projectReports.metrics.metrics.map((metric: any, idx: number) => (
																<TableRow key={idx}>
																	<TableCell className="font-medium">{metric.metric}</TableCell>
																	<TableCell>{metric.target}</TableCell>
																	<TableCell>{metric.actual}</TableCell>
																	<TableCell>{metric.variance}</TableCell>
																	<TableCell>
																		<Badge
																			variant={
																				metric.status === "On Target"
																					? "default"
																					: metric.status === "Above Target"
																						? "default"
																						: metric.status === "Below Target"
																							? "secondary"
																							: "destructive"
																			}
																		>
																			{metric.status}
																		</Badge>
																	</TableCell>
																</TableRow>
															))}
														</TableBody>
													</Table>
												</div>
											)}

											{/* Project Statistics */}
											{projectReports.stats && (
												<div>
													<Text className="text-lg font-semibold mb-4">Project Statistics</Text>
													<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
														<div className="p-4 rounded-lg bg-slate-50 border">
															<Text variant="body2" className="text-muted-foreground">
																Tasks
															</Text>
															<Text className="text-xl font-bold">
																{projectReports.stats.tasks?.completed || 0} / {projectReports.stats.tasks?.total || 0}
															</Text>
														</div>
														<div className="p-4 rounded-lg bg-slate-50 border">
															<Text variant="body2" className="text-muted-foreground">
																Deliverables
															</Text>
															<Text className="text-xl font-bold">
																{projectReports.stats.deliverables?.approved || 0} /{" "}
																{projectReports.stats.deliverables?.total || 0}
															</Text>
														</div>
														<div className="p-4 rounded-lg bg-slate-50 border">
															<Text variant="body2" className="text-muted-foreground">
																Risks
															</Text>
															<Text className="text-xl font-bold">
																{projectReports.stats.risks?.active || projectReports.stats.risks?.total || 0} active
															</Text>
														</div>
														<div className="p-4 rounded-lg bg-slate-50 border">
															<Text variant="body2" className="text-muted-foreground">
																Issues
															</Text>
															<Text className="text-xl font-bold">
																{projectReports.stats.issues?.open || projectReports.stats.issues?.total || 0} open
															</Text>
														</div>
													</div>
												</div>
											)}
										</div>
									) : (
										<div className="text-center py-12 text-muted-foreground">
											<Icon icon="solar:chart-2-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
											<Text>No performance reports available for this project.</Text>
										</div>
									)}
								</CardContent>
							</Card>
						</TabsContent>
					</Tabs>

					<Card>
						<CardHeader>
							<CardTitle>Reports & Actions</CardTitle>
							<CardDescription>Generate and export reports for this project</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 md:grid-cols-4 gap-4">
								<Button
									className="h-auto p-4 flex-col"
									onClick={async () => {
										try {
											const projectId = resolveProjectDbId(project);
											if (!projectId) {
												toast.error("Could not resolve project ID");
												return;
											}
											await loadProjectReports(projectId);
											setReportsTab("project-reports");
											toast.success("Performance report generated");
										} catch (error: any) {
											toast.error("Failed to generate report");
										}
									}}
								>
									<Icon icon="solar:document-text-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Performance Report</Text>
									<Text variant="body2" className="text-muted-foreground">
										Generate comprehensive report
									</Text>
								</Button>
								<Button variant="outline" className="h-auto p-4 flex-col" onClick={() => handleExportReport("pdf")}>
									<Icon icon="solar:download-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Export PDF</Text>
									<Text variant="body2" className="text-muted-foreground">
										Full implementation report
									</Text>
								</Button>
								<Button variant="outline" className="h-auto p-4 flex-col" onClick={() => handleExportReport("excel")}>
									<Icon icon="solar:file-excel-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Export CSV</Text>
									<Text variant="body2" className="text-muted-foreground">
										Open in Excel or Sheets
									</Text>
								</Button>
								<Button variant="outline" className="h-auto p-4 flex-col">
									<Icon icon="solar:check-circle-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Request Approval</Text>
									<Text variant="body2" className="text-muted-foreground">
										Move to next phase
									</Text>
								</Button>
							</div>
						</CardContent>
					</Card>

					{/* Activity Log */}
					<Card>
						<CardHeader>
							<CardTitle>Activity Log & Audit Trail</CardTitle>
							<CardDescription>Track all project activities and changes</CardDescription>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-[400px]">
								<div className="space-y-4">
									<div className="flex gap-4 p-3 rounded-lg border">
										<Icon icon="solar:user-bold-duotone" size={20} className="text-blue-600" />
										<div className="flex-1">
											<Text className="font-medium">Project created</Text>
											<Text variant="body2" className="text-muted-foreground">
												{formatDate(project.createdAt)} by {project.manager}
											</Text>
										</div>
									</div>
									{deliverables.slice(0, 5).map((deliverable) => (
										<div key={deliverable.id || deliverable.dbId} className="flex gap-4 p-3 rounded-lg border">
											<Icon icon="solar:document-text-bold-duotone" size={20} className="text-green-600" />
											<div className="flex-1">
												<Text className="font-medium">Deliverable submitted: {deliverable.title}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{formatDate(deliverable.submissionDate)} by {deliverable.submittedByName || "N/A"}
												</Text>
											</div>
										</div>
									))}
									{tasks.slice(0, 3).map((task) => (
										<div key={task.id || task.dbId} className="flex gap-4 p-3 rounded-lg border">
											<Icon icon="solar:checklist-bold-duotone" size={20} className="text-purple-600" />
											<div className="flex-1">
												<Text className="font-medium">Task updated: {task.title}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{formatDate(task.updatedAt)} - Status: {task.status}
												</Text>
											</div>
										</div>
									))}
								</div>
							</ScrollArea>
						</CardContent>
					</Card>

					{/* Collaboration & Messenger */}
					<Card>
						<CardHeader>
							<CardTitle>Collaboration & Messenger</CardTitle>
							<CardDescription>Project-based chat, file sharing, and discussions</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 gap-4">
								<Button
									variant="outline"
									className="h-auto p-6 flex-col"
									onClick={() => navigate(getCollaborationPath(controlPanel, "messenger"))}
								>
									<Icon icon="solar:chat-round-dots-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Messenger</Text>
									<Text variant="body2" className="text-muted-foreground">
										Project team chat
									</Text>
								</Button>
								<Button
									variant="outline"
									className="h-auto p-6 flex-col"
									onClick={() => navigate(getCollaborationPath(controlPanel, "discussion"))}
								>
									<Icon icon="solar:chat-square-call-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Discussions</Text>
									<Text variant="body2" className="text-muted-foreground">
										Project discussions
									</Text>
								</Button>
							</div>
						</CardContent>
					</Card>

					{/* Review Dialog */}
					<Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
						<DialogContent className="max-w-2xl">
							<DialogHeader>
								<DialogTitle>Review Work Report</DialogTitle>
								<DialogDescription>
									Review and approve or mark as reviewed the work report from {selectedReport?.staffName || "Employee"}
								</DialogDescription>
							</DialogHeader>
							{selectedReport && (
								<div className="space-y-4">
									<div>
										<Text variant="body2" className="font-semibold mb-2">
											Report Details
										</Text>
										<div className="p-3 rounded bg-muted/50 space-y-1">
											<Text variant="body2">
												<strong>Report ID:</strong> {selectedReport.reportId || selectedReport.id}
											</Text>
											<Text variant="body2">
												<strong>Type:</strong> {selectedReport.reportType?.replace(/\b\w/g, (l) => l.toUpperCase())}
											</Text>
											<Text variant="body2">
												<strong>Date:</strong> {formatDate(selectedReport.reportDate)}
											</Text>
											<Text variant="body2">
												<strong>Employee:</strong> {selectedReport.staffName || "N/A"}
											</Text>
										</div>
									</div>
									<div>
										<Label>Review Notes (Optional)</Label>
										<Textarea
											value={reviewNotes}
											onChange={(e) => setReviewNotes(e.target.value)}
											placeholder="Add any notes or comments about this work report..."
											rows={4}
										/>
									</div>
								</div>
							)}
							<DialogFooter>
								<Button
									variant="outline"
									onClick={() => {
										setReviewDialogOpen(false);
										setReviewNotes("");
										setSelectedReport(null);
									}}
								>
									Cancel
								</Button>
								<Button
									variant="secondary"
									onClick={() => selectedReport && handleReviewReport(selectedReport, "reviewed")}
								>
									<Icon icon="solar:check-read-bold-duotone" size={16} className="mr-2" />
									Mark as Reviewed
								</Button>
								<Button onClick={() => selectedReport && handleReviewReport(selectedReport, "approved")}>
									<Icon icon="solar:check-circle-bold-duotone" size={16} className="mr-2" />
									Approve
								</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>
				</TabsContent>
			</Tabs>

			<CreateProjectTeamMemberDialog
				open={createUserDialogOpen}
				onOpenChange={setCreateUserDialogOpen}
				projectId={resolveProjectDbId(project) ?? undefined}
				defaultProjectRole={projectPermissions.isPmPortal ? "team_lead" : "contributor"}
				defaultDepartmentId={departmentId || staff?.departmentId || null}
				creatorProjectRole={projectPermissions.role}
				isElevatedCreator={projectPermissions.isElevated}
				assignableRoles={projectPermissions.assignableRoles}
				onCreated={handleCreatedTeamUser}
			/>

			<AssignProjectTeamMembersDialog
				open={assignUsersDialogOpen}
				onOpenChange={setAssignUsersDialogOpen}
				excludedStaffIds={teamMembers.map((member) => member.id || member.dbId).filter(Boolean)}
				assignableRoles={resourceAssignableRoles}
				defaultRole={projectPermissions.isPmPortal ? "team_lead" : "contributor"}
				onAssign={handleAssignTeamMembers}
			/>

			<EditRiskIssueDialog
				open={Boolean(editRiskIssue)}
				onOpenChange={(open) => !open && setEditRiskIssue(null)}
				item={editRiskIssue}
				onSaved={() => {
					const projectDbId = resolveProjectDbId(project);
					if (projectDbId) loadRisks(projectDbId);
				}}
			/>

			<EditProjectResourceDialog
				open={Boolean(editResource)}
				onOpenChange={(open) => !open && setEditResource(null)}
				member={editResource}
				projectId={resolveProjectDbId(project)}
				assignableRoles={resourceAssignableRoles}
				onSaved={() => reloadProjectTeam()}
			/>

			<EditTaskDialog
				open={Boolean(editTask)}
				onOpenChange={(open) => !open && setEditTask(null)}
				task={editTask}
				onSaved={() => {
					const projectDbId = resolveProjectDbId(project);
					if (projectDbId) loadTasks(projectDbId);
				}}
			/>

			<EditDeliverableDialog
				open={Boolean(editDeliverable)}
				onOpenChange={(open) => !open && setEditDeliverable(null)}
				deliverable={editDeliverable}
				onSaved={() => {
					const projectDbId = resolveProjectDbId(project);
					if (projectDbId) loadDeliverables(projectDbId);
				}}
			/>

			<EditExpenseDialog
				open={Boolean(editExpense)}
				onOpenChange={(open) => !open && setEditExpense(null)}
				expense={editExpense}
				canViewFullFinance={projectPermissions.canViewFullFinance}
				onSaved={() => {
					const projectDbId = resolveProjectDbId(project);
					if (projectDbId) loadExpenses(projectDbId);
				}}
			/>

			<EditMilestoneDialog
				open={Boolean(editMilestone || createMilestonePhase)}
				onOpenChange={(open) => {
					if (!open) {
						setEditMilestone(null);
						setCreateMilestonePhase(null);
					}
				}}
				milestone={editMilestone}
				projectId={resolveProjectDbId(project) || 0}
				phasePreset={createMilestonePhase}
				defaultTargetDate={project.endDate}
				onSaved={() => {
					const projectDbId = resolveProjectDbId(project);
					if (projectDbId) loadMilestones(projectDbId);
				}}
			/>

			<ConfirmDeleteDialog
				open={Boolean(deleteTarget)}
				onOpenChange={(open) => !open && setDeleteTarget(null)}
				title={`Delete ${deleteTarget?.label || "item"}?`}
				description={`This will permanently remove this ${deleteTarget?.label?.toLowerCase() || "item"}. This action cannot be undone.`}
				onConfirm={handleConfirmDelete}
				isDeleting={isDeleting}
			/>

			<ReviewApprovalDialog
				open={Boolean(reviewTaskTarget)}
				onOpenChange={(open) => !open && setReviewTaskTarget(null)}
				title="Review Task Submission"
				description={
					reviewTaskTarget
						? `${getReviewStepDescription(reviewTaskTarget.approvalStage)} Task: "${reviewTaskTarget.title}".`
						: undefined
				}
				onConfirm={handleReviewTaskApproval}
			/>

			<SubmitTaskWorkDialog
				open={Boolean(submitTaskTarget)}
				onOpenChange={(open) => !open && setSubmitTaskTarget(null)}
				task={submitTaskTarget}
				projectRole={projectPermissions.role}
				onSubmitted={() => {
					const projectDbId = resolveProjectDbId(project);
					if (projectDbId) loadTasks(projectDbId);
				}}
			/>

			<ReviewApprovalDialog
				open={Boolean(reviewDeliverableTarget)}
				onOpenChange={(open) => !open && setReviewDeliverableTarget(null)}
				title="Review Deliverable"
				description={
					reviewDeliverableTarget
						? `Review deliverable "${reviewDeliverableTarget.title}" from ${reviewDeliverableTarget.submittedByName || "team lead"}.`
						: undefined
				}
				onConfirm={handleReviewDeliverableApproval}
			/>
		</div>
	);
}
