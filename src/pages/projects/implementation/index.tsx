import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { Progress } from "@/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { toast } from "sonner";
import implementationService, {
	type Implementation,
	type CreateImplementationRequest,
} from "@/api/services/implementationService";
import projectService from "@/api/services/projectService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import projectAssignmentService from "@/api/services/projectAssignmentService";
import { departmentService, type Department } from "@/api/services/departmentService";
import { useStaffInfo } from "@/store/staffStore";
import { PROJECT_TEAM_ROLES, formatProjectRole, type ProjectTeamMember } from "@/constants/project-team";
import CreateProjectTeamMemberDialog, {
	type CreatedProjectTeamMember,
} from "@/components/project-team/CreateProjectTeamMemberDialog";
import AssignProjectTeamMembersDialog, {
	type TeamMemberAssignment,
} from "@/components/project-team/AssignProjectTeamMembersDialog";
import projectTeamService from "@/api/services/projectTeamService";
import SuperAdminProjectHub from "@/components/projects/SuperAdminProjectHub";
import { resolveProjectRouteId } from "@/utils/project-utils";

interface ImplementationWithDetails extends Implementation {
	projectName?: string;
	projectDepartment?: string;
	description?: string;
	dbId?: number;
}

// Mock data removed - now fetching from database

const statusColors = {
	planning: "secondary",
	in_progress: "default",
	testing: "warning",
	deployment: "warning",
	completed: "success",
	on_hold: "destructive",
} as const;

const priorityColors = {
	low: "secondary",
	medium: "default",
	high: "warning",
	critical: "destructive",
} as const;

export default function ImplementationPage() {
	const navigate = useNavigate();
	const staff = useStaffInfo();
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [departmentFilter, setDepartmentFilter] = useState<string>("all");
	const [selectedTab, setSelectedTab] = useState("all");
	const [hubTab, setHubTab] = useState("projects");
	const [isDialogOpen, setIsDialogOpen] = useState(false);
	const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
	const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [implementations, setImplementations] = useState<ImplementationWithDetails[]>([]);
	const [projects, setProjects] = useState<any[]>([]);
	const [departments, setDepartments] = useState<Department[]>([]);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [selectedImplementation, setSelectedImplementation] = useState<ImplementationWithDetails | null>(null);
	const [implementationToDelete, setImplementationToDelete] = useState<ImplementationWithDetails | null>(null);
	const [projectTeam, setProjectTeam] = useState<ProjectTeamMember[]>([]);
	const [assignUsersDialogOpen, setAssignUsersDialogOpen] = useState(false);
	const [createUserDialogOpen, setCreateUserDialogOpen] = useState(false);

	// Form state
	const [formData, setFormData] = useState<CreateImplementationRequest>({
		title: "",
		client: "",
		description: "",
		startDate: "",
		endDate: "",
		status: "planning",
		progress: 0,
		budget: 0,
		spent: 0,
		assignedTo: "",
		teamSize: 0,
		priority: "medium",
		projectId: undefined,
	});

	// Load implementations, projects, departments, and staff
	useEffect(() => {
		console.log("useEffect triggered - loading data");
		console.log("Staff info:", staff);
		loadImplementations();
		loadProjects();
		loadDepartments();
		loadStaffMembers();
	}, []);

	const loadImplementations = async () => {
		try {
			setIsLoading(true);
			// For superadmin control panel, fetch all implementations from database
			const params: any = {
				limit: 1000,
				includeAll: true, // Always include all implementations for superadmin
			};

			const response = await implementationService.getImplementations(params);

			// Handle different response structures
			let implementationsData: Implementation[] = [];

			if (response && typeof response === "object") {
				if (response.success && response.data) {
					implementationsData = Array.isArray(response.data) ? response.data : [];
				} else if (Array.isArray(response)) {
					implementationsData = response;
				} else if (response.data && Array.isArray(response.data)) {
					implementationsData = response.data;
				}
			}

			setImplementations(implementationsData);
		} catch (error: any) {
			console.error("Error loading implementations:", error);
			toast.error(error.message || "Failed to load implementations");
			setImplementations([]);
		} finally {
			setIsLoading(false);
		}
	};

	const loadProjects = async () => {
		try {
			const response = await projectService.getProjects({ limit: 1000 });
			if (response.success && response.data) {
				setProjects(response.data);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
		}
	};

	const loadDepartments = async () => {
		try {
			const response = await departmentService.getDepartments({ limit: 1000 });
			if (response.success && response.data) {
				setDepartments(response.data || []);
			}
		} catch (error: any) {
			console.error("Error loading departments:", error);
		}
	};

	const loadStaffMembers = async () => {
		try {
			setIsLoadingStaff(true);
			const response = await staffService.getStaffList({ limit: 1000 });
			if (response.success && response.data) {
				setStaffMembers(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error: any) {
			console.error("Error loading staff members:", error);
		} finally {
			setIsLoadingStaff(false);
		}
	};

	const getStaffRecordId = (member: StaffUser) => member.dbId || parseInt(member.id || "0", 10);

	const getLinkedProjectId = () => formData.projectId || selectedImplementation?.projectId || undefined;

	const reloadProjectTeamFromApi = async (projectId?: number) => {
		const resolvedProjectId = projectId || getLinkedProjectId();
		if (!resolvedProjectId) return;

		try {
			const response = await projectTeamService.getProjectResources(resolvedProjectId);
			if (response.success && response.data?.members?.length) {
				setProjectTeam(
					response.data.members.map((member) => ({
						staffId: member.id,
						role: member.projectRole || "contributor",
					})),
				);
			}
		} catch (error) {
			console.error("Error reloading project team from API:", error);
		}
	};

	const handleCreatedTeamUser = async (member: CreatedProjectTeamMember) => {
		if (member.staff) {
			setStaffMembers((prev) => {
				const exists = prev.some((staff) => getStaffRecordId(staff) === member.staffId);
				return exists ? prev : [...prev, member.staff as StaffUser];
			});
		} else {
			await loadStaffMembers();
		}

		const linkedProjectId = getLinkedProjectId();

		if (linkedProjectId) {
			await reloadProjectTeamFromApi(linkedProjectId);
			return;
		}

		if (member.role === "project_manager") {
			setProjectManager(member.staffId);
		} else {
			setProjectTeam((prev) => {
				if (prev.some((teamMember) => teamMember.staffId === member.staffId)) return prev;
				return [...prev, { staffId: member.staffId, role: member.role }];
			});
		}

		toast.success(
			member.existingUser
				? "User added to the team list. Save the implementation to persist assignments."
				: "User created. Save the implementation to link them to the project.",
		);
	};

	const setProjectManager = (staffId: number) => {
		setProjectTeam((prev) => {
			const withoutConflicts = prev.filter((member) => member.role !== "project_manager" && member.staffId !== staffId);
			return [{ staffId, role: "project_manager" }, ...withoutConflicts];
		});
	};

	const projectManagerId = projectTeam.find((member) => member.role === "project_manager")?.staffId;

	const handleAssignTeamMembers = async (members: TeamMemberAssignment[]) => {
		const linkedProjectId = getLinkedProjectId();

		if (linkedProjectId) {
			const response = await projectTeamService.assignMembers(linkedProjectId, members);
			if (!response.success) {
				throw new Error(response.message || "Failed to assign team members");
			}
			toast.success(response.message || "Team members assigned successfully");
			await reloadProjectTeamFromApi(linkedProjectId);
			return;
		}

		setProjectTeam((prev) => {
			const next = [...prev];
			for (const member of members) {
				if (member.projectRole === "project_manager") {
					continue;
				}
				if (next.some((teamMember) => teamMember.staffId === member.staffId)) continue;
				next.push({ staffId: member.staffId, role: member.projectRole });
			}
			return next;
		});

		toast.success(
			`${members.length} user${members.length === 1 ? "" : "s"} added to the team. Save the implementation to persist assignments.`,
		);
	};

	const updateTeamMemberRole = (staffId: number, role: string) => {
		setProjectTeam((prev) =>
			prev.map((member) => {
				if (member.staffId !== staffId) return member;
				if (role === "project_manager") {
					return { ...member, role };
				}
				return { ...member, role };
			}),
		);

		if (role === "project_manager") {
			setProjectTeam((prev) => {
				const selected = prev.find((member) => member.staffId === staffId);
				if (!selected) return prev;
				const others = prev
					.filter((member) => member.staffId !== staffId)
					.map((member) => (member.role === "project_manager" ? { ...member, role: "team_lead" } : member));
				return [{ staffId, role: "project_manager" }, ...others];
			});
		}
	};

	const removeTeamMember = (staffId: number) => {
		setProjectTeam((prev) => prev.filter((member) => member.staffId !== staffId));
	};

	const loadProjectTeamForImplementation = async (implementation: ImplementationWithDetails) => {
		if (implementation.projectId) {
			try {
				const resourcesResponse = await projectTeamService.getProjectResources(implementation.projectId);
				if (resourcesResponse.success && resourcesResponse.data?.members?.length) {
					setProjectTeam(
						resourcesResponse.data.members.map((member) => ({
							staffId: member.id,
							role: member.projectRole || "contributor",
						})),
					);

					setStaffMembers((prev) => {
						const next = [...prev];
						for (const member of resourcesResponse.data.members) {
							if (prev.some((staff) => getStaffRecordId(staff) === member.id)) continue;
							next.push({
								id: String(member.id),
								dbId: member.id,
								firstName: member.firstName,
								lastName: member.lastName,
								email: member.email || "",
								position: member.position || "",
								role: member.projectRole,
							} as StaffUser);
						}
						return next;
					});
					return;
				}

				const response = await projectAssignmentService.getProjectAssignments({
					projectId: implementation.projectId,
					limit: 1000,
				});
				if (response.success && Array.isArray(response.data) && response.data.length > 0) {
					setProjectTeam(
						response.data.map((assignment) => ({
							staffId: assignment.staffId,
							role: assignment.role || "contributor",
						})),
					);
					return;
				}
			} catch (error) {
				console.error("Error loading project team:", error);
			}
		}

		const emails = (implementation.assignedTo || "")
			.split(",")
			.map((email) => email.trim())
			.filter(Boolean);

		const fallbackTeam = emails
			.map((email, index) => {
				const member = staffMembers.find((staff) => staff.email === email);
				if (!member) return null;
				return {
					staffId: getStaffRecordId(member),
					role: index === 0 ? "project_manager" : "contributor",
				};
			})
			.filter(Boolean) as ProjectTeamMember[];

		setProjectTeam(fallbackTeam);
	};

	const renderProjectTeamFields = () => (
		<div className="space-y-4 rounded-lg border p-4">
			<div>
				<Label>Project Manager</Label>
				<p className="text-xs text-muted-foreground mb-2">
					The project manager leads delivery and has full access to this implementation.
				</p>
				<Select
					value={projectManagerId ? String(projectManagerId) : "__none__"}
					onValueChange={(value) => {
						if (value === "__none__") return;
						setProjectManager(parseInt(value, 10));
					}}
				>
					<SelectTrigger>
						<SelectValue placeholder={isLoadingStaff ? "Loading staff..." : "Select project manager"} />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="__none__">Select project manager</SelectItem>
						{staffMembers
							.filter((member) => getStaffRecordId(member))
							.map((member) => {
								const staffId = String(getStaffRecordId(member));
								return (
									<SelectItem key={staffId} value={staffId}>
										{member.firstName} {member.lastName} ({member.email})
									</SelectItem>
								);
							})}
					</SelectContent>
				</Select>
			</div>

			<div className="space-y-3">
				<div className="flex items-start justify-between gap-3">
					<div>
						<Label>Project Team</Label>
						<p className="text-xs text-muted-foreground">
							Assign multiple existing users or create a new project team user directly from here.
						</p>
					</div>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={() => {
							if (!getLinkedProjectId()) {
								toast.error("Link or save this implementation to a project before creating assigned users");
								return;
							}
							setCreateUserDialogOpen(true);
						}}
					>
						<Icon icon="solar:user-plus-rounded-bold-duotone" className="mr-2 h-4 w-4" />
						Create User
					</Button>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<Button type="button" variant="outline" size="sm" onClick={() => setAssignUsersDialogOpen(true)}>
						<Icon icon="solar:users-group-two-rounded-bold-duotone" className="mr-2 h-4 w-4" />
						Assign Users
					</Button>
				</div>

				{projectTeam.length === 0 ? (
					<p className="text-sm text-muted-foreground">No project team members added yet.</p>
				) : (
					<div className="space-y-2">
						{projectTeam.map((member) => {
							const staffMember = staffMembers.find((staff) => getStaffRecordId(staff) === member.staffId);
							return (
								<div key={member.staffId} className="flex items-center justify-between rounded-md border px-3 py-2">
									<div>
										<p className="font-medium">
											{staffMember ? `${staffMember.firstName} ${staffMember.lastName}` : `Staff #${member.staffId}`}
										</p>
										<p className="text-xs text-muted-foreground">
											{staffMember?.email || "No email"} • {formatProjectRole(member.role)}
											{staffMember?.position ? ` • ${staffMember.position}` : ""}
										</p>
									</div>
									<div className="flex items-center gap-2">
										<Select value={member.role} onValueChange={(value) => updateTeamMemberRole(member.staffId, value)}>
											<SelectTrigger className="w-[170px]">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{PROJECT_TEAM_ROLES.map((role) => (
													<SelectItem key={role.value} value={role.value}>
														{role.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
										<Button type="button" variant="ghost" size="icon" onClick={() => removeTeamMember(member.staffId)}>
											<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-4 w-4" />
										</Button>
									</div>
								</div>
							);
						})}
					</div>
				)}
			</div>
		</div>
	);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!formData.title || !formData.client || !formData.startDate || !formData.endDate) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (new Date(formData.startDate) > new Date(formData.endDate)) {
			toast.error("End date must be after start date");
			return;
		}

		if (!projectTeam.some((member) => member.role === "project_manager")) {
			toast.error("Please select a project manager");
			return;
		}

		try {
			setIsLoading(true);
			const response = await implementationService.createImplementation({
				...formData,
				team: projectTeam,
				teamSize: projectTeam.length,
			});

			if (response.success) {
				toast.success("Implementation created successfully");
				setIsDialogOpen(false);
				resetForm();
				loadImplementations();
			} else {
				toast.error(response.message || "Failed to create implementation");
			}
		} catch (error: any) {
			console.error("Error creating implementation:", error);
			toast.error(error.message || "Failed to create implementation");
		} finally {
			setIsLoading(false);
		}
	};

	const resetForm = () => {
		setFormData({
			title: "",
			client: "",
			description: "",
			startDate: "",
			endDate: "",
			status: "planning",
			progress: 0,
			budget: 0,
			spent: 0,
			assignedTo: "",
			teamSize: 0,
			priority: "medium",
			projectId: undefined,
		});
		setProjectTeam([]);
	};

	const filteredImplementations = implementations.filter((impl) => {
		const matchesSearch =
			impl.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			impl.client?.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus = statusFilter === "all" || impl.status === statusFilter;
		const matchesDepartment = departmentFilter === "all" || impl.projectDepartment === departmentFilter;
		const matchesTab =
			selectedTab === "all" ||
			(selectedTab === "active" && !["completed", "on_hold"].includes(impl.status)) ||
			(selectedTab === "completed" && impl.status === "completed") ||
			(selectedTab === "critical" && impl.priority === "critical");
		return matchesSearch && matchesStatus && matchesDepartment && matchesTab;
	});

	const totalBudget = filteredImplementations.reduce((sum, impl) => sum + (impl.budget || 0), 0);
	const totalSpent = filteredImplementations.reduce((sum, impl) => sum + (impl.spent || 0), 0);
	const activeImplementations = filteredImplementations.filter(
		(impl) => !["completed", "on_hold"].includes(impl.status),
	).length;
	const completedImplementations = filteredImplementations.filter((impl) => impl.status === "completed").length;
	const averageProgress =
		filteredImplementations.length > 0
			? Math.round(
					filteredImplementations.reduce((sum, impl) => sum + (impl.progress || 0), 0) / filteredImplementations.length,
				)
			: 0;

	const formatCurrency = (amount: number) => {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 0,
		}).format(amount);
	};

	const getStatusLabel = (status: string) => {
		return status
			.split("_")
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(" ");
	};

	const getPriorityLabel = (priority: string) => {
		return priority.charAt(0).toUpperCase() + priority.slice(1);
	};

	const getBudgetUtilization = (spent: number, budget: number) => {
		return Math.round((spent / budget) * 100);
	};

	const handleView = (implementation: ImplementationWithDetails) => {
		const routeId =
			(implementation.projectId && String(implementation.projectId)) ||
			resolveProjectRouteId({ dbId: implementation.dbId, id: implementation.id } as any) ||
			implementation.dbId ||
			implementation.id;
		navigate(`/projects/implementation/${routeId}`);
	};

	const handleEdit = async (implementation: ImplementationWithDetails) => {
		setSelectedImplementation(implementation);
		setFormData({
			title: implementation.title,
			client: implementation.client,
			description: implementation.description || "",
			startDate: implementation.startDate,
			endDate: implementation.endDate,
			status: implementation.status,
			progress: implementation.progress,
			budget: implementation.budget,
			spent: implementation.spent,
			assignedTo: implementation.assignedTo || "",
			teamSize: implementation.teamSize,
			priority: implementation.priority,
			projectId: implementation.projectId,
		});
		await loadProjectTeamForImplementation(implementation);
		setIsEditDialogOpen(true);
	};

	const handleUpdate = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!selectedImplementation) return;

		if (!formData.title || !formData.client || !formData.startDate || !formData.endDate) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (new Date(formData.startDate) > new Date(formData.endDate)) {
			toast.error("End date must be after start date");
			return;
		}

		if (!projectTeam.some((member) => member.role === "project_manager")) {
			toast.error("Please select a project manager");
			return;
		}

		try {
			setIsLoading(true);
			const idToUse = selectedImplementation.dbId || selectedImplementation.id;
			const response = await implementationService.updateImplementation(idToUse, {
				...formData,
				team: projectTeam,
				teamSize: projectTeam.length,
			});

			if (response.success) {
				toast.success("Implementation updated successfully");
				setIsEditDialogOpen(false);
				setSelectedImplementation(null);
				resetForm();
				loadImplementations();
			} else {
				toast.error(response.message || "Failed to update implementation");
			}
		} catch (error: any) {
			console.error("Error updating implementation:", error);
			toast.error(error.message || "Failed to update implementation");
		} finally {
			setIsLoading(false);
		}
	};

	const handleDeleteClick = (implementation: ImplementationWithDetails) => {
		setImplementationToDelete(implementation);
		setIsDeleteDialogOpen(true);
	};

	const handleConfirmDelete = async () => {
		if (!implementationToDelete) return;

		try {
			setIsLoading(true);
			const idToUse = implementationToDelete.dbId || implementationToDelete.id;
			await implementationService.deleteImplementation(idToUse);
			toast.success("Implementation deleted successfully");
			setIsDeleteDialogOpen(false);
			setImplementationToDelete(null);
			loadImplementations();
		} catch (error: any) {
			console.error("Error deleting implementation:", error);
			toast.error(error.message || "Failed to delete implementation");
		} finally {
			setIsLoading(false);
		}
	};

	const getAssignedStaffNames = (assignedTo?: string): string[] => {
		if (!assignedTo) return [];
		// assignedTo is a comma-separated string of emails
		const emails = assignedTo
			.split(",")
			.map((e) => e.trim())
			.filter(Boolean);
		return emails.map((email) => {
			const staff = staffMembers.find((s) => s.email === email);
			return staff ? `${staff.firstName} ${staff.lastName}` : email;
		});
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Project Management</h1>
					<p className="text-muted-foreground">Manage every project — each opens its own implementation workspace</p>
				</div>
				{hubTab === "registry" && (
					<Button onClick={() => setIsDialogOpen(true)}>
						<Icon icon="solar:add-circle-bold-duotone" className="mr-2 h-4 w-4" />
						New Implementation Record
					</Button>
				)}
			</div>

			<Tabs value={hubTab} onValueChange={setHubTab} className="space-y-6">
				<TabsList>
					<TabsTrigger value="projects">All Projects</TabsTrigger>
					<TabsTrigger value="registry">Implementation Records</TabsTrigger>
				</TabsList>

				<TabsContent value="projects" className="space-y-6">
					<SuperAdminProjectHub />
				</TabsContent>

				<TabsContent value="registry" className="space-y-6">
					<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
						<Card>
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">Total Projects</CardTitle>
								<Icon icon="solar:settings-bold-duotone" className="h-4 w-4 text-muted-foreground" />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">{implementations.length}</div>
								<p className="text-xs text-muted-foreground">{filteredImplementations.length} shown</p>
							</CardContent>
						</Card>
						<Card>
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">Active Projects</CardTitle>
								<Icon icon="solar:settings-bold-duotone" className="h-4 w-4 text-muted-foreground" />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">{activeImplementations}</div>
								<p className="text-xs text-muted-foreground">{completedImplementations} completed</p>
							</CardContent>
						</Card>
						<Card>
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">Total Budget</CardTitle>
								<Icon icon="solar:dollar-bold-duotone" className="h-4 w-4 text-muted-foreground" />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">{formatCurrency(totalBudget)}</div>
								<p className="text-xs text-muted-foreground">{formatCurrency(totalSpent)} spent</p>
							</CardContent>
						</Card>
						<Card>
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">Average Progress</CardTitle>
								<Icon icon="solar:chart-bold-duotone" className="h-4 w-4 text-muted-foreground" />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">{averageProgress}%</div>
								<p className="text-xs text-muted-foreground">Across all projects</p>
							</CardContent>
						</Card>
						<Card>
							<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
								<CardTitle className="text-sm font-medium">Budget Utilization</CardTitle>
								<Icon icon="solar:pie-chart-bold-duotone" className="h-4 w-4 text-muted-foreground" />
							</CardHeader>
							<CardContent>
								<div className="text-2xl font-bold">
									{totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}%
								</div>
								<p className="text-xs text-muted-foreground">Of total budget</p>
							</CardContent>
						</Card>
					</div>

					{/* Tabs for different views */}
					<Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-4">
						<TabsList>
							<TabsTrigger value="all">All Projects</TabsTrigger>
							<TabsTrigger value="active">Active</TabsTrigger>
							<TabsTrigger value="completed">Completed</TabsTrigger>
							<TabsTrigger value="critical">Critical</TabsTrigger>
						</TabsList>

						<TabsContent value={selectedTab} className="space-y-4">
							<Card>
								<CardHeader>
									<CardTitle>Implementation Projects</CardTitle>
									<CardDescription>Track progress and manage active implementations</CardDescription>
								</CardHeader>
								<CardContent>
									<div className="flex items-center space-x-2 mb-4">
										<Input
											placeholder="Search implementations..."
											value={searchTerm}
											onChange={(e) => setSearchTerm(e.target.value)}
											className="max-w-sm"
										/>
										<Select value={statusFilter} onValueChange={setStatusFilter}>
											<SelectTrigger className="w-[180px]">
												<SelectValue placeholder="Filter by status" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="all">All Status</SelectItem>
												<SelectItem value="planning">Planning</SelectItem>
												<SelectItem value="in_progress">In Progress</SelectItem>
												<SelectItem value="testing">Testing</SelectItem>
												<SelectItem value="deployment">Deployment</SelectItem>
												<SelectItem value="completed">Completed</SelectItem>
												<SelectItem value="on_hold">On Hold</SelectItem>
											</SelectContent>
										</Select>
										<Select value={departmentFilter} onValueChange={setDepartmentFilter}>
											<SelectTrigger className="w-[200px]">
												<SelectValue placeholder="Filter by department" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="all">All Departments</SelectItem>
												{departments
													.filter((dept) => dept.name)
													.map((dept) => (
														<SelectItem key={dept.id} value={dept.name}>
															{dept.name}
														</SelectItem>
													))}
											</SelectContent>
										</Select>
									</div>

									<div className="overflow-x-auto">
										<Table>
											<TableHeader>
												<TableRow>
													<TableHead>Implementation</TableHead>
													<TableHead>Project</TableHead>
													<TableHead>Department</TableHead>
													<TableHead>Client</TableHead>
													<TableHead>Project Team</TableHead>
													<TableHead>Status</TableHead>
													<TableHead>Progress</TableHead>
													<TableHead>Budget</TableHead>
													<TableHead>Priority</TableHead>
													<TableHead>Team Size</TableHead>
													<TableHead>Timeline</TableHead>
													<TableHead>Actions</TableHead>
												</TableRow>
											</TableHeader>
											<TableBody>
												{isLoading ? (
													<TableRow>
														<TableCell colSpan={12} className="text-center py-8">
															<Icon icon="solar:loading-bold-duotone" className="h-6 w-6 animate-spin mx-auto" />
														</TableCell>
													</TableRow>
												) : filteredImplementations.length === 0 ? (
													<TableRow>
														<TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
															<div className="space-y-2">
																<p>No implementations found</p>
																{implementations.length > 0 && (
																	<p className="text-xs">
																		Total implementations: {implementations.length} (filtered out by search/filters)
																	</p>
																)}
															</div>
														</TableCell>
													</TableRow>
												) : (
													filteredImplementations.map((implementation, index) => {
														const assignedStaff = getAssignedStaffNames(implementation.assignedTo);
														const uniqueKey = implementation.dbId || implementation.id || `impl-${index}`;
														return (
															<TableRow key={uniqueKey}>
																<TableCell>
																	<div>
																		<div className="font-medium">{implementation.title}</div>
																		<div className="text-sm text-muted-foreground">{implementation.id}</div>
																		{implementation.description && (
																			<div className="text-xs text-muted-foreground mt-1 line-clamp-1">
																				{implementation.description}
																			</div>
																		)}
																	</div>
																</TableCell>
																<TableCell>
																	{implementation.projectName ? (
																		<div className="text-sm font-medium">{implementation.projectName}</div>
																	) : (
																		<span className="text-sm text-muted-foreground">No project</span>
																	)}
																</TableCell>
																<TableCell>
																	{implementation.projectDepartment ? (
																		<Badge variant="outline" className="text-xs">
																			{implementation.projectDepartment}
																		</Badge>
																	) : (
																		<span className="text-sm text-muted-foreground">No department</span>
																	)}
																</TableCell>
																<TableCell>{implementation.client}</TableCell>
																<TableCell>
																	{assignedStaff.length > 0 ? (
																		<div className="flex flex-wrap gap-1 max-w-[200px]">
																			{assignedStaff.slice(0, 2).map((name, idx) => (
																				<Badge key={idx} variant="outline" className="text-xs">
																					{name}
																				</Badge>
																			))}
																			{assignedStaff.length > 2 && (
																				<Badge variant="outline" className="text-xs">
																					+{assignedStaff.length - 2}
																				</Badge>
																			)}
																		</div>
																	) : (
																		<span className="text-sm text-muted-foreground">Unassigned</span>
																	)}
																</TableCell>
																<TableCell>
																	<Badge variant={statusColors[implementation.status]}>
																		{getStatusLabel(implementation.status)}
																	</Badge>
																</TableCell>
																<TableCell>
																	<div className="space-y-1">
																		<Progress value={implementation.progress} className="w-20" />
																		<span className="text-sm text-muted-foreground">{implementation.progress}%</span>
																	</div>
																</TableCell>
																<TableCell>
																	<div className="space-y-1">
																		<div className="font-medium text-sm">
																			{formatCurrency(implementation.spent)} / {formatCurrency(implementation.budget)}
																		</div>
																		<div className="text-xs text-muted-foreground">
																			{getBudgetUtilization(implementation.spent, implementation.budget)}% utilized
																		</div>
																	</div>
																</TableCell>
																<TableCell>
																	<Badge variant={priorityColors[implementation.priority]}>
																		{getPriorityLabel(implementation.priority)}
																	</Badge>
																</TableCell>
																<TableCell>
																	<div className="flex items-center space-x-1">
																		<Icon icon="solar:users-group-rounded-bold-duotone" className="h-4 w-4" />
																		<span>{implementation.teamSize}</span>
																	</div>
																</TableCell>
																<TableCell>
																	<div className="text-sm">
																		<div>Start: {implementation.startDate}</div>
																		<div>End: {implementation.endDate}</div>
																	</div>
																</TableCell>
																<TableCell>
																	<div className="flex items-center space-x-1">
																		<Button
																			variant="ghost"
																			size="sm"
																			onClick={() => handleView(implementation)}
																			title="Manage Project"
																		>
																			<Icon icon="solar:settings-bold-duotone" className="h-4 w-4" />
																		</Button>
																		<Button
																			variant="ghost"
																			size="sm"
																			onClick={() => handleEdit(implementation)}
																			title="Edit"
																		>
																			<Icon icon="solar:edit-bold-duotone" className="h-4 w-4" />
																		</Button>
																		<Button
																			variant="ghost"
																			size="sm"
																			onClick={() => handleDeleteClick(implementation)}
																			title="Delete"
																		>
																			<Icon
																				icon="solar:trash-bin-trash-bold-duotone"
																				className="h-4 w-4 text-destructive"
																			/>
																		</Button>
																	</div>
																</TableCell>
															</TableRow>
														);
													})
												)}
											</TableBody>
										</Table>
									</div>
								</CardContent>
							</Card>
						</TabsContent>
					</Tabs>

					{/* Create Implementation Dialog */}
					<Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
						<DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
							<DialogHeader>
								<DialogTitle>Create New Implementation Process</DialogTitle>
								<DialogDescription>Add a new implementation process to track project execution</DialogDescription>
							</DialogHeader>
							<form onSubmit={handleSubmit} className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									{/* Title */}
									<div className="space-y-2">
										<Label htmlFor="title">
											Title <span className="text-destructive">*</span>
										</Label>
										<Input
											id="title"
											value={formData.title}
											onChange={(e) => setFormData({ ...formData, title: e.target.value })}
											placeholder="Implementation title"
											required
										/>
									</div>

									{/* Client */}
									<div className="space-y-2">
										<Label htmlFor="client">
											Client <span className="text-destructive">*</span>
										</Label>
										<Input
											id="client"
											value={formData.client}
											onChange={(e) => setFormData({ ...formData, client: e.target.value })}
											placeholder="Client name"
											required
										/>
									</div>

									{/* Project */}
									<div className="space-y-2">
										<Label htmlFor="projectId">Project (Optional)</Label>
										<Select
											value={formData.projectId?.toString() || "__none__"}
											onValueChange={(value) =>
												setFormData({
													...formData,
													projectId: value && value !== "__none__" ? parseInt(value) : undefined,
												})
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select a project" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="__none__">None</SelectItem>
												{projects
													.filter((project) => project.dbId || project.id)
													.map((project) => {
														const projectId = String(project.dbId || project.id);
														return (
															<SelectItem key={projectId} value={projectId}>
																{project.name}
															</SelectItem>
														);
													})}
											</SelectContent>
										</Select>
									</div>

									{/* Project Team */}
									{renderProjectTeamFields()}

									{/* Start Date */}
									<div className="space-y-2">
										<Label htmlFor="startDate">
											Start Date <span className="text-destructive">*</span>
										</Label>
										<Input
											id="startDate"
											type="date"
											value={formData.startDate}
											onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
											required
										/>
									</div>

									{/* End Date */}
									<div className="space-y-2">
										<Label htmlFor="endDate">
											End Date <span className="text-destructive">*</span>
										</Label>
										<Input
											id="endDate"
											type="date"
											value={formData.endDate}
											onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
											required
										/>
									</div>

									{/* Status */}
									<div className="space-y-2">
										<Label htmlFor="status">Status</Label>
										<Select
											value={formData.status}
											onValueChange={(value: any) => setFormData({ ...formData, status: value })}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="planning">Planning</SelectItem>
												<SelectItem value="in_progress">In Progress</SelectItem>
												<SelectItem value="testing">Testing</SelectItem>
												<SelectItem value="deployment">Deployment</SelectItem>
												<SelectItem value="completed">Completed</SelectItem>
												<SelectItem value="on_hold">On Hold</SelectItem>
											</SelectContent>
										</Select>
									</div>

									{/* Priority */}
									<div className="space-y-2">
										<Label htmlFor="priority">Priority</Label>
										<Select
											value={formData.priority}
											onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="low">Low</SelectItem>
												<SelectItem value="medium">Medium</SelectItem>
												<SelectItem value="high">High</SelectItem>
												<SelectItem value="critical">Critical</SelectItem>
											</SelectContent>
										</Select>
									</div>

									{/* Progress */}
									<div className="space-y-2">
										<Label htmlFor="progress">Progress (%)</Label>
										<Input
											id="progress"
											type="number"
											min="0"
											max="100"
											value={formData.progress || 0}
											onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) || 0 })}
										/>
									</div>

									{/* Team Size */}
									<div className="space-y-2">
										<Label>Team Size</Label>
										<Input value={projectTeam.length} readOnly />
									</div>

									{/* Budget */}
									<div className="space-y-2">
										<Label htmlFor="budget">Budget</Label>
										<Input
											id="budget"
											type="number"
											min="0"
											step="0.01"
											value={formData.budget || 0}
											onChange={(e) => setFormData({ ...formData, budget: parseFloat(e.target.value) || 0 })}
										/>
									</div>

									{/* Spent */}
									<div className="space-y-2">
										<Label htmlFor="spent">Spent</Label>
										<Input
											id="spent"
											type="number"
											min="0"
											step="0.01"
											value={formData.spent || 0}
											onChange={(e) => setFormData({ ...formData, spent: parseFloat(e.target.value) || 0 })}
										/>
									</div>
								</div>

								{/* Description */}
								<div className="space-y-2">
									<Label htmlFor="description">Description</Label>
									<Textarea
										id="description"
										value={formData.description || ""}
										onChange={(e) => setFormData({ ...formData, description: e.target.value })}
										placeholder="Implementation description..."
										rows={4}
									/>
								</div>

								<DialogFooter>
									<Button
										type="button"
										variant="outline"
										onClick={() => {
											setIsDialogOpen(false);
											resetForm();
										}}
									>
										Cancel
									</Button>
									<Button type="submit" disabled={isLoading}>
										{isLoading ? (
											<>
												<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
												Creating...
											</>
										) : (
											<>
												<Icon icon="solar:add-circle-bold-duotone" className="mr-2 h-4 w-4" />
												Create Implementation
											</>
										)}
									</Button>
								</DialogFooter>
							</form>
						</DialogContent>
					</Dialog>

					{/* Edit Implementation Dialog */}
					<Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
						<DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
							<DialogHeader>
								<DialogTitle>Edit Implementation</DialogTitle>
								<DialogDescription>Update implementation details</DialogDescription>
							</DialogHeader>
							<form onSubmit={handleUpdate} className="space-y-4">
								<div className="grid grid-cols-2 gap-4">
									{/* Title */}
									<div className="space-y-2">
										<Label htmlFor="edit-title">
											Title <span className="text-destructive">*</span>
										</Label>
										<Input
											id="edit-title"
											value={formData.title}
											onChange={(e) => setFormData({ ...formData, title: e.target.value })}
											placeholder="Implementation title"
											required
										/>
									</div>

									{/* Client */}
									<div className="space-y-2">
										<Label htmlFor="edit-client">
											Client <span className="text-destructive">*</span>
										</Label>
										<Input
											id="edit-client"
											value={formData.client}
											onChange={(e) => setFormData({ ...formData, client: e.target.value })}
											placeholder="Client name"
											required
										/>
									</div>

									{/* Project */}
									<div className="space-y-2">
										<Label htmlFor="edit-projectId">Project (Optional)</Label>
										<Select
											value={formData.projectId?.toString() || "__none__"}
											onValueChange={(value) =>
												setFormData({
													...formData,
													projectId: value && value !== "__none__" ? parseInt(value) : undefined,
												})
											}
										>
											<SelectTrigger>
												<SelectValue placeholder="Select a project" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="__none__">None</SelectItem>
												{projects
													.filter((project) => project.dbId || project.id)
													.map((project) => {
														const projectId = String(project.dbId || project.id);
														return (
															<SelectItem key={projectId} value={projectId}>
																{project.name}
															</SelectItem>
														);
													})}
											</SelectContent>
										</Select>
									</div>

									{/* Project Team */}
									{renderProjectTeamFields()}

									{/* Start Date */}
									<div className="space-y-2">
										<Label htmlFor="edit-startDate">
											Start Date <span className="text-destructive">*</span>
										</Label>
										<Input
											id="edit-startDate"
											type="date"
											value={formData.startDate}
											onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
											required
										/>
									</div>

									{/* End Date */}
									<div className="space-y-2">
										<Label htmlFor="edit-endDate">
											End Date <span className="text-destructive">*</span>
										</Label>
										<Input
											id="edit-endDate"
											type="date"
											value={formData.endDate}
											onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
											required
										/>
									</div>

									{/* Status */}
									<div className="space-y-2">
										<Label htmlFor="edit-status">Status</Label>
										<Select
											value={formData.status}
											onValueChange={(value: any) => setFormData({ ...formData, status: value })}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="planning">Planning</SelectItem>
												<SelectItem value="in_progress">In Progress</SelectItem>
												<SelectItem value="testing">Testing</SelectItem>
												<SelectItem value="deployment">Deployment</SelectItem>
												<SelectItem value="completed">Completed</SelectItem>
												<SelectItem value="on_hold">On Hold</SelectItem>
											</SelectContent>
										</Select>
									</div>

									{/* Priority */}
									<div className="space-y-2">
										<Label htmlFor="edit-priority">Priority</Label>
										<Select
											value={formData.priority}
											onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="low">Low</SelectItem>
												<SelectItem value="medium">Medium</SelectItem>
												<SelectItem value="high">High</SelectItem>
												<SelectItem value="critical">Critical</SelectItem>
											</SelectContent>
										</Select>
									</div>

									{/* Progress */}
									<div className="space-y-2">
										<Label htmlFor="edit-progress">Progress (%)</Label>
										<Input
											id="edit-progress"
											type="number"
											min="0"
											max="100"
											value={formData.progress || 0}
											onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) || 0 })}
										/>
									</div>

									{/* Team Size */}
									<div className="space-y-2">
										<Label>Team Size</Label>
										<Input value={projectTeam.length} readOnly />
									</div>

									{/* Budget */}
									<div className="space-y-2">
										<Label htmlFor="edit-budget">Budget</Label>
										<Input
											id="edit-budget"
											type="number"
											min="0"
											step="0.01"
											value={formData.budget || 0}
											onChange={(e) => setFormData({ ...formData, budget: parseFloat(e.target.value) || 0 })}
										/>
									</div>

									{/* Spent */}
									<div className="space-y-2">
										<Label htmlFor="edit-spent">Spent</Label>
										<Input
											id="edit-spent"
											type="number"
											min="0"
											step="0.01"
											value={formData.spent || 0}
											onChange={(e) => setFormData({ ...formData, spent: parseFloat(e.target.value) || 0 })}
										/>
									</div>
								</div>

								{/* Description */}
								<div className="space-y-2">
									<Label htmlFor="edit-description">Description</Label>
									<Textarea
										id="edit-description"
										value={formData.description || ""}
										onChange={(e) => setFormData({ ...formData, description: e.target.value })}
										placeholder="Implementation description..."
										rows={4}
									/>
								</div>

								<DialogFooter>
									<Button
										type="button"
										variant="outline"
										onClick={() => {
											setIsEditDialogOpen(false);
											setSelectedImplementation(null);
											resetForm();
										}}
									>
										Cancel
									</Button>
									<Button type="submit" disabled={isLoading}>
										{isLoading ? (
											<>
												<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
												Updating...
											</>
										) : (
											<>
												<Icon icon="solar:check-circle-bold-duotone" className="mr-2 h-4 w-4" />
												Update Implementation
											</>
										)}
									</Button>
								</DialogFooter>
							</form>
						</DialogContent>
					</Dialog>

					{/* Delete Confirmation Dialog */}
					<Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Are you sure?</DialogTitle>
								<DialogDescription>
									This will permanently delete the implementation "{implementationToDelete?.title}". This action cannot
									be undone.
								</DialogDescription>
							</DialogHeader>
							<DialogFooter>
								<Button
									variant="outline"
									onClick={() => {
										setIsDeleteDialogOpen(false);
										setImplementationToDelete(null);
									}}
								>
									Cancel
								</Button>
								<Button variant="destructive" onClick={handleConfirmDelete} disabled={isLoading}>
									{isLoading ? (
										<>
											<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
											Deleting...
										</>
									) : (
										<>
											<Icon icon="solar:trash-bin-trash-bold-duotone" className="mr-2 h-4 w-4" />
											Delete
										</>
									)}
								</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>

					<CreateProjectTeamMemberDialog
						open={createUserDialogOpen}
						onOpenChange={setCreateUserDialogOpen}
						projectId={getLinkedProjectId()}
						defaultProjectRole="contributor"
						defaultDepartmentId={staff?.departmentId || null}
						creatorProjectRole="project_manager"
						isElevatedCreator
						onCreated={handleCreatedTeamUser}
					/>

					<AssignProjectTeamMembersDialog
						open={assignUsersDialogOpen}
						onOpenChange={setAssignUsersDialogOpen}
						excludedStaffIds={projectTeam.map((member) => member.staffId).filter(Boolean)}
						assignableRoles={PROJECT_TEAM_ROLES.filter((role) => role.value !== "project_manager").map(
							(role) => role.value,
						)}
						defaultRole="contributor"
						onAssign={handleAssignTeamMembers}
					/>
				</TabsContent>
			</Tabs>
		</div>
	);
}
