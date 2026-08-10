import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Progress } from "@/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import { useStaffInfo } from "@/store/staffStore";
import projectTeamService, { type ProjectTeamWorkspace } from "@/api/services/projectTeamService";
import { formatProjectRole, getRoleCapabilities } from "@/constants/project-team";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";

export default function ProjectTeamDashboard() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const staff = useStaffInfo();
	const { formatCurrency } = useCurrencyFormat();
	const [workspace, setWorkspace] = useState<ProjectTeamWorkspace | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	const loadWorkspace = useCallback(async () => {
		try {
			setIsLoading(true);
			const response = await projectTeamService.getWorkspace();
			if (response.success && response.data) {
				setWorkspace(response.data);
			}
		} catch (error) {
			console.error("Error loading project team workspace:", error);
			toast.error("Failed to load your project workspace");
		} finally {
			setIsLoading(false);
		}
	}, []);

	useDashboardRefresh(loadWorkspace);

	const stats = workspace?.stats;
	const projects = workspace?.projects || [];
	const assignments = workspace?.assignments || [];
	const tasks = workspace?.tasks || [];
	const isContributorPortal = portalBase === "/contributor";

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">
						{isContributorPortal ? "Contributor Workspace" : "My Project Workspace"}
					</h1>
					<Text className="text-gray-600 mt-1">
						{isContributorPortal
							? `Welcome back, ${staff?.firstName || "Contributor"} ${staff?.lastName || ""} • Complete assigned tasks, submit deliverables, and track your project work`
							: `Welcome back, ${staff?.firstName || "Team Member"} ${staff?.lastName || ""} • See what you are assigned to and work on implementation projects`}
					</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="secondary" className="bg-blue-100 text-blue-800">
						<Icon icon="solar:users-group-two-rounded-bold-duotone" size={16} className="mr-1" />
						{staff?.position || staff?.role || "Project Team"}
					</Badge>
					<Button variant="outline" onClick={() => navigate(portalPath(portalBase, "/collaboration/messenger"))}>
						<Icon icon="solar:chat-round-dots-bold-duotone" size={16} className="mr-2" />
						Messenger
					</Button>
				</div>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Assigned Projects</CardTitle>
						<Icon icon="solar:folder-open-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{stats?.totalProjects || 0}</div>
						<Text variant="body2" className="text-muted-foreground">
							{stats?.activeProjects || 0} active
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">My Role</CardTitle>
						<Icon icon="solar:crown-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{stats?.managedProjects || 0}</div>
						<Text variant="body2" className="text-muted-foreground">
							Projects you manage or lead
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
						<Icon icon="solar:checklist-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{stats?.openTasks || 0}</div>
						<Text variant="body2" className="text-muted-foreground">
							Assigned to you
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
						<Icon icon="solar:danger-triangle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{stats?.overdueTasks || 0}</div>
						<Text variant="body2" className="text-muted-foreground">
							Needs attention
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Deliverables</CardTitle>
						<Icon icon="solar:file-check-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{stats?.myDeliverables || 0}</div>
						<Text variant="body2" className="text-muted-foreground">
							{stats?.pendingDeliverables || 0} pending
						</Text>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>What I Am Assigned To</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex items-center justify-center py-8">
							<Icon icon="solar:loading-circle-bold-duotone" size={28} className="animate-spin" />
						</div>
					) : assignments.length === 0 && projects.length === 0 ? (
						<div className="text-center py-8 text-muted-foreground">
							<Text>You are not assigned to any implementation project yet.</Text>
							<Text variant="body2" className="mt-2">
								Your project manager will add you to a project team.
							</Text>
						</div>
					) : (
						<div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
							{(assignments.length > 0 ? assignments : projects).map((item: any) => {
								const projectId = item.projectId || item.dbId;
								const role = item.role || item.projectRole;
								const capabilities = item.capabilities || getRoleCapabilities(role);
								return (
									<div key={`${projectId}-${role}`} className="rounded-lg border p-4 space-y-3">
										<div className="flex items-start justify-between gap-3">
											<div>
												<Text className="font-semibold text-lg">{item.projectName || item.name}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{item.projectClient || item.client} • Manager:{" "}
													{item.projectManager || item.managerName || item.manager || "N/A"}
												</Text>
											</div>
											<Badge
												variant={
													item.canManage || role === "project_manager" || role === "team_lead" ? "default" : "outline"
												}
											>
												{formatProjectRole(role)}
											</Badge>
										</div>

										<div className="flex items-center gap-2 text-sm text-muted-foreground">
											<Icon icon="solar:calendar-bold-duotone" size={16} />
											<span>
												{item.projectStartDate || item.startDate || item.assignmentStartDate || "—"} to{" "}
												{item.projectEndDate || item.endDate || item.assignmentEndDate || "—"}
											</span>
										</div>

										<div>
											<Text variant="body2" className="font-medium mb-1">
												Your responsibilities
											</Text>
											<ul className="text-sm text-muted-foreground space-y-1 list-disc pl-5">
												{capabilities.slice(0, 3).map((capability: string) => (
													<li key={capability}>{capability}</li>
												))}
											</ul>
										</div>

										<div className="flex flex-wrap gap-2 pt-1">
											<Button size="sm" onClick={() => navigate(`/project-team/implementation/${projectId}`)}>
												Open Project
											</Button>
											<Button
												size="sm"
												variant="outline"
												onClick={() => navigate(`/project-team/implementation/${projectId}?tab=tasks`)}
											>
												My Tasks
											</Button>
											{role !== "viewer" && (
												<Button
													size="sm"
													variant="outline"
													onClick={() => navigate(`/project-team/work-reports/create?projectId=${projectId}`)}
												>
													Submit Report
												</Button>
											)}
										</div>
									</div>
								);
							})}
						</div>
					)}
				</CardContent>
			</Card>

			<div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between">
						<CardTitle>Implementation Projects</CardTitle>
						<Button variant="outline" size="sm" onClick={() => navigate("/project-team/projects")}>
							View All
						</Button>
					</CardHeader>
					<CardContent>
						{projects.length === 0 ? (
							<Text className="text-muted-foreground">No projects assigned.</Text>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Project</TableHead>
										<TableHead>Role</TableHead>
										<TableHead>Progress</TableHead>
										<TableHead />
									</TableRow>
								</TableHeader>
								<TableBody>
									{projects.slice(0, 5).map((project) => (
										<TableRow key={project.dbId || project.id}>
											<TableCell>
												<div className="font-medium">{project.name}</div>
												<div className="text-xs text-muted-foreground">{project.client}</div>
											</TableCell>
											<TableCell>
												<Badge variant={project.canManage ? "default" : "outline"}>
													{formatProjectRole(project.projectRole)}
												</Badge>
											</TableCell>
											<TableCell>
												<div className="flex items-center gap-2">
													<Progress value={project.progress || 0} className="w-16 h-2" />
													<span className="text-sm">{project.progress || 0}%</span>
												</div>
											</TableCell>
											<TableCell>
												<Button
													size="sm"
													variant="outline"
													onClick={() => navigate(`/project-team/implementation/${project.dbId || project.id}`)}
												>
													Work
												</Button>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between">
						<CardTitle>My Tasks</CardTitle>
						<Button variant="outline" size="sm" onClick={() => navigate("/project-team/tasks")}>
							View All
						</Button>
					</CardHeader>
					<CardContent>
						{tasks.length === 0 ? (
							<Text className="text-muted-foreground">No tasks assigned yet.</Text>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Task</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Due</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{tasks.slice(0, 6).map((task) => (
										<TableRow key={task.id || task.dbId}>
											<TableCell className="font-medium">{task.title || task.name}</TableCell>
											<TableCell>
												<Badge variant={task.status === "overdue" ? "destructive" : "secondary"}>
													{task.status?.replace(/_/g, " ")}
												</Badge>
											</TableCell>
											<TableCell>{task.dueDate || "—"}</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>
			</div>

			{projects.length > 0 && (
				<Card>
					<CardHeader>
						<CardTitle>Project Budget Snapshot</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							{projects.slice(0, 3).map((project) => (
								<div key={`budget-${project.dbId || project.id}`} className="rounded-lg border p-4">
									<Text className="font-medium">{project.name}</Text>
									<Text variant="body2" className="text-muted-foreground mt-1">
										{formatProjectRole(project.projectRole)} • {project.client}
									</Text>
									<Text className="mt-3 text-sm">
										Spent {formatCurrency(project.spent || 0)} of {formatCurrency(project.budget || 0)}
									</Text>
								</div>
							))}
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
