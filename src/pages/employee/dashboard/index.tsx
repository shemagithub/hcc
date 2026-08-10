import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useStaffInfo } from "@/store/staffStore";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { Progress } from "@/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import projectTeamService, { type ProjectTeamWorkspace } from "@/api/services/projectTeamService";
import { toast } from "sonner";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { usePortalBasePath, portalPath } from "@/hooks/use-portal-base-path";
import { CostDonutChart, HorizontalBarChart, GaugeChart, ProgressBarsChart } from "@/components/dashboard-charts";
import EmployeeTeamSkillsBridge from "@/components/employee-team-skills-bridge";

export default function EmployeeDashboard() {
	const staff = useStaffInfo();
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [workspace, setWorkspace] = useState<ProjectTeamWorkspace | null>(null);
	const [staffInfo, setStaffInfo] = useState<any>(staff);

	const loadDashboardData = async () => {
		try {
			const response = await projectTeamService.getWorkspace();
			if (response.success && response.data) {
				setWorkspace(response.data);
			}
		} catch (error: any) {
			console.error("Error loading dashboard data:", error);
			toast.error("Failed to load dashboard data");
		}
	};

	useDashboardRefresh(loadDashboardData);

	useEffect(() => {
		if (!staff || Object.keys(staff).length === 0) {
			const storedStaffInfo = localStorage.getItem("staffInfo");
			if (storedStaffInfo) {
				try {
					const parsed = JSON.parse(storedStaffInfo);
					setStaffInfo(parsed);
				} catch (e) {
					console.error("Error parsing staff info:", e);
				}
			}
		} else {
			setStaffInfo(staff);
		}
	}, [staff]);

	const projects = workspace?.projects || [];
	const tasks = workspace?.tasks || [];
	const stats = workspace?.stats;

	const totalProjects = stats?.totalProjects || projects.length;
	const activeProjects =
		stats?.activeProjects || projects.filter((p) => p.status === "ongoing" || p.status === "planning").length;
	const totalTasks = stats?.totalTasks || tasks.length;
	const completedTasks = tasks.filter((t) => t.status === "completed").length;
	const overdueTasks =
		stats?.overdueTasks ||
		tasks.filter((t) => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== "completed").length;
	const tasksDueToday = tasks.filter((t) => {
		const today = new Date().toISOString().split("T")[0];
		return t.dueDate === today && t.status !== "completed";
	}).length;

	const taskCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
	const averageProjectProgress =
		projects.length > 0 ? Math.round(projects.reduce((sum, p) => sum + (p.progress || 0), 0) / projects.length) : 0;

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Employee Dashboard</h1>
					<Text className="text-gray-600 mt-1">
						Welcome back, {staffInfo?.firstName || "Employee"} {staffInfo?.lastName || ""} • Your work overview
					</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="secondary" className="bg-blue-100 text-blue-800">
						<Icon icon="solar:user-bold-duotone" size={16} className="mr-1" />
						{staffInfo?.role || "Employee"}
					</Badge>
					<Button variant="outline" onClick={() => navigate("/employee/collaboration/messenger")}>
						<Icon icon="solar:chat-round-dots-bold-duotone" size={16} className="mr-2" />
						Messenger
					</Button>
				</div>
			</div>

			{/* Personal Overview KPIs */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Assigned Projects</CardTitle>
						<Icon icon="solar:folder-open-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{totalProjects}</div>
						<Text variant="body2" className="text-muted-foreground">
							{activeProjects} active
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
						<Icon icon="solar:checklist-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{totalTasks}</div>
						<Text variant="body2" className="text-muted-foreground">
							{completedTasks} completed
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Tasks Due Today</CardTitle>
						<Icon icon="solar:calendar-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{tasksDueToday}</div>
						<Text variant="body2" className="text-muted-foreground">
							Requires attention
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
						<Icon icon="solar:danger-triangle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{overdueTasks}</div>
						<Text variant="body2" className="text-muted-foreground">
							Action needed
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Task Completion</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{taskCompletionRate}%</div>
						<Text variant="body2" className="text-muted-foreground">
							Completion rate
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Charts Row */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<Card>
					<CardHeader>
						<CardTitle>Task Status Breakdown</CardTitle>
					</CardHeader>
					<CardContent>
						<CostDonutChart
							title="Task Status"
							total={totalTasks || 1}
							data={[
								{ label: "Completed", value: completedTasks, color: "#10b981" },
								{
									label: "In Progress",
									value: tasks.filter((t) => t.status === "in_progress").length,
									color: "#3b82f6",
								},
								{ label: "Pending", value: tasks.filter((t) => t.status === "pending").length, color: "#f59e0b" },
								{ label: "Overdue", value: overdueTasks, color: "#ef4444" },
							]}
						/>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Project Progress</CardTitle>
					</CardHeader>
					<CardContent>
						<ProgressBarsChart
							title="My Projects Progress"
							sections={projects.slice(0, 5).map((p) => ({
								label: p.name || "Unnamed Project",
								current: p.progress || 0,
								target: 100,
								unit: "%",
								showTarget: true,
							}))}
						/>
					</CardContent>
				</Card>
			</div>

			{/* Tasks Due Today & This Week */}
			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle>Tasks Due Today</CardTitle>
							<Button variant="outline" size="sm" onClick={() => navigate("/employee/tasks")}>
								View All
							</Button>
						</div>
					</CardHeader>
					<CardContent>
						{tasksDueToday === 0 ? (
							<div className="text-center py-8 text-muted-foreground">
								<Icon icon="solar:check-circle-bold-duotone" size={48} className="mx-auto mb-2 opacity-50" />
								<p>No tasks due today. Great work!</p>
							</div>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Task</TableHead>
										<TableHead>Project</TableHead>
										<TableHead>Priority</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{tasks
										.filter((t) => {
											const today = new Date().toISOString().split("T")[0];
											return t.dueDate === today && t.status !== "completed";
										})
										.map((task) => (
											<TableRow key={task.id}>
												<TableCell className="font-medium">{task.title || task.name}</TableCell>
												<TableCell>{task.projectName || task.project}</TableCell>
												<TableCell>
													<Badge variant={task.priority === "High" ? "destructive" : "secondary"}>
														{task.priority}
													</Badge>
												</TableCell>
												<TableCell>
													<Badge variant={task.status === "in_progress" ? "default" : "secondary"}>{task.status}</Badge>
												</TableCell>
											</TableRow>
										))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle>My Active Projects</CardTitle>
							<Button variant="outline" size="sm" onClick={() => navigate("/employee/projects")}>
								View All
							</Button>
						</div>
					</CardHeader>
					<CardContent>
						{activeProjects === 0 ? (
							<div className="text-center py-8 text-muted-foreground">
								<Icon icon="solar:folder-open-bold-duotone" size={48} className="mx-auto mb-2 opacity-50" />
								<p>No active projects assigned.</p>
							</div>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Project</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Progress</TableHead>
										<TableHead>Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{projects
										.filter((p) => p.status === "ongoing" || p.status === "planning")
										.slice(0, 5)
										.map((project) => (
											<TableRow key={project.id}>
												<TableCell className="font-medium">{project.name || "Unnamed Project"}</TableCell>
												<TableCell>
													<Badge variant={project.status === "ongoing" ? "default" : "secondary"}>
														{project.status}
													</Badge>
												</TableCell>
												<TableCell>
													<div className="flex items-center gap-2">
														<Progress value={project.progress || 0} className="w-24" />
														<span className="text-sm text-muted-foreground">{project.progress || 0}%</span>
													</div>
												</TableCell>
												<TableCell>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => navigate(`/employee/projects/${project.id}`)}
													>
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
			</div>

			{/* Team Skills Integration */}
			<EmployeeTeamSkillsBridge showFullCard={true} />

			{/* Quick Actions */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
				<Card className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate("/employee/work-reports/create")}>
					<CardContent className="pt-4">
						<div className="flex items-center gap-3">
							<Icon icon="solar:document-text-bold-duotone" size={32} className="text-blue-600" />
							<div>
								<Text className="font-medium">Submit Work Report</Text>
								<Text className="text-sm text-muted-foreground">Daily/Weekly report</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate("/employee/time-activity")}>
					<CardContent className="pt-4">
						<div className="flex items-center gap-3">
							<Icon icon="solar:clock-circle-bold-duotone" size={32} className="text-green-600" />
							<div>
								<Text className="font-medium">Log Time</Text>
								<Text className="text-sm text-muted-foreground">Track working hours</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate("/employee/deliverables")}>
					<CardContent className="pt-4">
						<div className="flex items-center gap-3">
							<Icon icon="solar:file-check-bold-duotone" size={32} className="text-purple-600" />
							<div>
								<Text className="font-medium">Upload Deliverable</Text>
								<Text className="text-sm text-muted-foreground">Submit work output</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card
					className="hover:bg-gray-50 cursor-pointer"
					onClick={() => navigate(portalPath(portalBase, "/leave/request"))}
				>
					<CardContent className="pt-4">
						<div className="flex items-center gap-3">
							<Icon icon="solar:calendar-bold-duotone" size={32} className="text-teal-600" />
							<div>
								<Text className="font-medium">Request Leave</Text>
								<Text className="text-sm text-muted-foreground">Submit time off</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card className="hover:bg-gray-50 cursor-pointer" onClick={() => navigate("/employee/requests/create")}>
					<CardContent className="pt-4">
						<div className="flex items-center gap-3">
							<Icon icon="solar:hand-money-bold-duotone" size={32} className="text-orange-600" />
							<div>
								<Text className="font-medium">Request Resource</Text>
								<Text className="text-sm text-muted-foreground">Tools, materials, etc.</Text>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
