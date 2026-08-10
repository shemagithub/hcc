import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useStaffInfo } from "@/store/staffStore";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";
import { useNavigate } from "react-router";
import { useState, useEffect, useCallback } from "react";
import { Progress } from "@/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { ScrollArea } from "@/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/ui/avatar";
import departmentService from "@/api/services/departmentService";
import projectService, { type Project } from "@/api/services/projectService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import { toast } from "sonner";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";
import {
	CostDonutChart,
	ComparisonBarChart,
	UsageAreaChart,
	HorizontalBarChart,
	GaugeChart,
	ProgressBarsChart,
} from "@/components/dashboard-charts";

// Mock alerts - will be replaced with real notifications later
const mockAlerts = [
	{ id: 1, type: "urgent", message: "Project status updates available", time: "2h ago" },
	{ id: 2, type: "warning", message: "Review pending deliverables", time: "5h ago" },
	{ id: 3, type: "info", message: "New project updates available", time: "1d ago" },
];

export default function DepartmentDirectorDashboard() {
	const staff = useStaffInfo();
	const { departmentId, departmentName, hasDepartment } = useCurrentUserDepartment();
	const { formatCurrency } = useCurrencyFormat();
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [department, setDepartment] = useState<any>(null);
	const [projects, setProjects] = useState<Project[]>([]);
	const [teamMembers, setTeamMembers] = useState<StaffUser[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [staffInfo, setStaffInfo] = useState<any>(staff);

	const loadDashboardData = useCallback(async () => {
		try {
			setIsLoading(true);

			if (hasDepartment && departmentId) {
				try {
					const deptResponse = await departmentService.getDepartmentById(departmentId);
					if (deptResponse.success && deptResponse.data) {
						setDepartment(deptResponse.data);
					}
				} catch (error) {
					console.error("Error loading department:", error);
				}
			}

			const projectParams: any = { limit: 100 };
			if (hasDepartment && departmentId) {
				projectParams.departmentId = departmentId;
			} else if (hasDepartment && departmentName) {
				projectParams.department = departmentName;
			}

			const projectsResponse = await projectService.getProjects(projectParams);
			if (projectsResponse.success && projectsResponse.data) {
				setProjects(Array.isArray(projectsResponse.data) ? projectsResponse.data : []);
			}

			const staffParams: any = { limit: 100 };
			if (hasDepartment && departmentId) {
				staffParams.department = departmentId.toString();
			}

			const staffResponse = await staffService.getStaffList(staffParams);
			if (staffResponse && staffResponse.staff) {
				setTeamMembers(Array.isArray(staffResponse.staff) ? staffResponse.staff : []);
			} else if (Array.isArray(staffResponse)) {
				setTeamMembers(staffResponse);
			}
		} catch (error: any) {
			console.error("Error loading dashboard data:", error);
			toast.error("Failed to load dashboard data");
		} finally {
			setIsLoading(false);
		}
	}, [departmentId, departmentName, hasDepartment]);

	useDashboardRefresh(loadDashboardData);

	useEffect(() => {
		if (!staff || Object.keys(staff).length === 0) {
			const storedStaffInfo = localStorage.getItem("staffInfo");
			if (storedStaffInfo) {
				try {
					setStaffInfo(JSON.parse(storedStaffInfo));
				} catch (e) {
					console.error("Error parsing staff info:", e);
				}
			}
		} else {
			setStaffInfo(staff);
		}
	}, [staff]);

	// Calculate KPIs from real data
	const totalProjects = projects.length;
	const activeProjects = projects.filter(
		(p) => p.status === "ongoing" || p.status === "planning" || p.status === "near_completion",
	).length;
	const completedProjects = projects.filter((p) => p.status === "completed").length;
	const atRiskProjects = projects.filter(
		(p) => p.status === "overdue" || p.priority === "critical" || p.priority === "high",
	).length;

	const totalBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
	const usedBudget = projects.reduce((sum, p) => sum + (p.spent || 0), 0);
	const budgetUsagePercent = totalBudget > 0 ? (usedBudget / totalBudget) * 100 : 0;

	const totalStaff = teamMembers.length;
	const activeStaff = teamMembers.filter((m) => m.status === "active").length;

	// Mock deliverables count - will be replaced when deliverable service is available
	const pendingDeliverables = 0;
	const qualityIssues = 0;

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

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Department Director Dashboard</h1>
					<Text className="text-gray-600 mt-1">
						Welcome back, {staffInfo?.firstName || staff?.firstName || "Director"}{" "}
						{staffInfo?.lastName || staff?.lastName || ""} • {department?.name || "Department"} Overview
					</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="secondary" className="bg-blue-100 text-blue-800">
						<Icon icon="solar:user-id-bold-duotone" size={16} className="mr-1" />
						{staffInfo?.role || staff?.role || "Department Director"}
					</Badge>
					{department?.name && (
						<Badge variant="outline" className="bg-blue-50 text-blue-800">
							<Icon icon="solar:buildings-bold-duotone" size={16} className="mr-1" />
							{department.name}
						</Badge>
					)}
					<Button variant="outline" onClick={() => navigate(portalPath(portalBase, "/collaboration/messenger"))}>
						<Icon icon="solar:chat-round-dots-bold-duotone" size={16} className="mr-2" />
						Messenger
					</Button>
				</div>
			</div>

			{/* Key KPI Cards */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Projects</CardTitle>
						<Icon icon="solar:folder-open-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{totalProjects}</div>
						<Text variant="body2" className="text-muted-foreground">
							{activeProjects} active, {completedProjects} completed
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Projects at Risk</CardTitle>
						<Icon icon="solar:danger-triangle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{atRiskProjects}</div>
						<Text variant="body2" className="text-muted-foreground">
							Requires immediate attention
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Budget Usage</CardTitle>
						<Icon icon="solar:dollar-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{budgetUsagePercent.toFixed(1)}%</div>
						<Text variant="body2" className="text-muted-foreground">
							{formatCurrency(usedBudget)} / {formatCurrency(totalBudget)}
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Team Staff</CardTitle>
						<Icon icon="solar:users-group-rounded-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{totalStaff}</div>
						<Text variant="body2" className="text-muted-foreground">
							{activeStaff} active
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
						<Icon icon="solar:document-text-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{pendingDeliverables}</div>
						<Text variant="body2" className="text-muted-foreground">
							Awaiting approval
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Quality Issues</CardTitle>
						<Icon icon="solar:shield-warning-bold-duotone" size={20} className="text-yellow-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-yellow-600">{qualityIssues}</div>
						<Text variant="body2" className="text-muted-foreground">
							Needs attention
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Charts Section */}
			<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
				{/* Budget Breakdown */}
				<CostDonutChart
					title="Budget Breakdown"
					total={totalBudget}
					data={[
						{
							label: "Used",
							value: usedBudget,
							color: "#ef4444",
						},
						{
							label: "Remaining",
							value: totalBudget - usedBudget,
							color: "#10b981",
						},
					]}
					currency={
						formatCurrency(0)
							.replace(/[\d.,]/g, "")
							.trim() || "$"
					}
				/>

				{/* Project Status Comparison */}
				<ComparisonBarChart
					title="Project Status"
					period1={{ label: "Active", value: activeProjects }}
					period2={{ label: "Completed", value: completedProjects }}
					currency=""
					showPercentage={false}
				/>

				{/* Projects by Status */}
				<HorizontalBarChart
					title="Projects by Status"
					data={[
						{ label: "Ongoing", value: projects.filter((p) => p.status === "ongoing").length },
						{ label: "Planning", value: projects.filter((p) => p.status === "planning").length },
						{ label: "Completed", value: completedProjects },
						{ label: "At Risk", value: atRiskProjects },
					]}
					unit="projects"
					showTopNote={true}
					topNoteText="Top statuses make up {percentage}% of projects"
					color="#3b82f6"
				/>

				{/* Budget Utilization Trend */}
				<UsageAreaChart
					title="Budget Utilization Trend"
					historicalData={[
						{ date: "Q1", value: usedBudget * 0.25 },
						{ date: "Q2", value: usedBudget * 0.5 },
						{ date: "Q3", value: usedBudget * 0.75 },
					]}
					predictedData={[{ date: "Q4", value: usedBudget }]}
					historicalLabel="Actual"
					predictedLabel="Forecast"
					predictedValue={usedBudget}
					unit={
						formatCurrency(0)
							.replace(/[\d.,]/g, "")
							.trim() || "$"
					}
				/>

				{/* Budget Usage Gauge */}
				<GaugeChart
					title="Budget Usage"
					value={budgetUsagePercent}
					maxValue={100}
					unit="%"
					color={budgetUsagePercent > 90 ? "#ef4444" : budgetUsagePercent > 75 ? "#f59e0b" : "#10b981"}
				/>

				{/* Department Progress */}
				<ProgressBarsChart
					title="Department Progress"
					sections={[
						{
							label: "Budget Utilization",
							current: usedBudget,
							target: totalBudget,
							unit:
								formatCurrency(0)
									.replace(/[\d.,]/g, "")
									.trim() || "$",
							showTarget: true,
						},
						{
							label: "Project Completion",
							current: completedProjects,
							target: totalProjects,
							unit: "projects",
							showTarget: true,
						},
						{
							label: "Team Utilization",
							current: activeStaff,
							target: totalStaff,
							unit: "staff",
							showTarget: true,
						},
					]}
				/>
			</div>

			{/* Main Content Grid */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Left Column - Project Performance & Deliverables */}
				<div className="lg:col-span-2 space-y-6">
					{/* Project Performance Summary */}
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:chart-square-bold-duotone" size={20} />
									Project Performance Summary
								</CardTitle>
								<Button variant="outline" size="sm" onClick={() => navigate("/department-director/projects")}>
									View All
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
									<Text className="ml-3">Loading projects...</Text>
								</div>
							) : projects.length === 0 ? (
								<div className="text-center py-8 text-muted-foreground">
									<Text>No projects found for your department.</Text>
								</div>
							) : (
								<div className="space-y-4">
									{projects.slice(0, 5).map((project) => (
										<div key={project.id || project.dbId} className="p-4 rounded-lg border">
											<div className="flex items-start justify-between mb-3">
												<div className="flex-1">
													<div className="flex items-center gap-2 mb-1">
														<Text className="font-semibold">{project.name}</Text>
														<Badge variant={getStatusBadgeVariant(project.status)}>
															{project.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase()) || "N/A"}
														</Badge>
														{(project.priority === "high" || project.priority === "critical") && (
															<Badge variant="destructive">High Priority</Badge>
														)}
													</div>
													<Text variant="body2" className="text-muted-foreground mb-2">
														Client: {project.client} • Department: {project.department || "N/A"}
													</Text>
													<div className="flex items-center gap-4 mb-2">
														<Text variant="body2" className="text-sm">
															Completion: {project.progress || 0}%
														</Text>
														<Text variant="body2" className="text-sm">
															Budget: {formatCurrency(project.spent || 0)} / {formatCurrency(project.budget || 0)}
														</Text>
													</div>
													<Progress value={project.progress || 0} className="h-2" />
												</div>
											</div>
										</div>
									))}
								</div>
							)}
						</CardContent>
					</Card>

					{/* Deliverables & Reviews */}
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:document-text-bold-duotone" size={20} />
									Deliverables & Reviews
								</CardTitle>
								<Button variant="outline" size="sm" onClick={() => navigate("/department-director/deliverables")}>
									View All
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-circle-bold-duotone" size={24} className="animate-spin text-primary" />
									<Text className="ml-3">Loading deliverables...</Text>
								</div>
							) : (
								<div className="text-center py-8 text-muted-foreground">
									<Text>Deliverables data will be available soon.</Text>
									<Text variant="body2" className="mt-2">
										This feature is being integrated with the backend.
									</Text>
								</div>
							)}
						</CardContent>
					</Card>
				</div>

				{/* Right Column - Team, Quality, Alerts */}
				<div className="space-y-6">
					{/* Team & Resources */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:users-group-rounded-bold-duotone" size={20} />
								Team & Resources
							</CardTitle>
						</CardHeader>
						<CardContent>
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-circle-bold-duotone" size={24} className="animate-spin text-primary" />
									<Text className="ml-3">Loading team...</Text>
								</div>
							) : teamMembers.length === 0 ? (
								<div className="text-center py-8 text-muted-foreground">
									<Text>No team members found for your department.</Text>
								</div>
							) : (
								<>
									<div className="space-y-3">
										{teamMembers.slice(0, 5).map((member) => (
											<div key={member.id} className="flex items-center justify-between p-3 rounded-lg border">
												<div className="flex items-center gap-3 flex-1">
													<Avatar className="h-10 w-10">
														<AvatarFallback>
															{member.firstName?.[0] || ""}
															{member.lastName?.[0] || ""}
														</AvatarFallback>
													</Avatar>
													<div className="flex-1">
														<Text className="text-sm font-medium">
															{member.firstName} {member.lastName}
														</Text>
														<Text variant="body2" className="text-muted-foreground">
															{member.position || member.role || "Staff"}
														</Text>
													</div>
												</div>
												<Badge variant={member.status === "active" ? "default" : "secondary"}>
													{member.status || "N/A"}
												</Badge>
											</div>
										))}
									</div>
									<Button
										className="w-full mt-4"
										variant="outline"
										onClick={() => navigate("/department-director/team")}
									>
										View Team Details
									</Button>
								</>
							)}
						</CardContent>
					</Card>

					{/* Quality & Compliance */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:shield-check-bold-duotone" size={20} />
								Quality & Compliance
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-3">
								<div className="flex items-center justify-between p-2 rounded-lg bg-green-50">
									<div className="flex items-center gap-2">
										<Icon icon="solar:check-circle-bold-duotone" size={16} className="text-green-600" />
										<Text className="text-sm">Compliance Status</Text>
									</div>
									<Badge variant="default" className="bg-green-600">
										95%
									</Badge>
								</div>
								<div className="flex items-center justify-between p-2 rounded-lg bg-blue-50">
									<div className="flex items-center gap-2">
										<Icon icon="solar:document-text-bold-duotone" size={16} className="text-blue-600" />
										<Text className="text-sm">Standards Met</Text>
									</div>
									<Badge variant="default" className="bg-blue-600">
										12/13
									</Badge>
								</div>
								<div className="flex items-center justify-between p-2 rounded-lg bg-yellow-50">
									<div className="flex items-center gap-2">
										<Icon icon="solar:shield-warning-bold-duotone" size={16} className="text-yellow-600" />
										<Text className="text-sm">ESIA Requirements</Text>
									</div>
									<Badge variant="warning">Pending</Badge>
								</div>
							</div>
							<Button
								className="w-full mt-4"
								variant="outline"
								onClick={() => navigate("/department-director/quality")}
							>
								View Quality Dashboard
							</Button>
						</CardContent>
					</Card>

					{/* Alerts & Notifications */}
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:bell-bing-bold-duotone" size={20} />
									Alerts & Notifications
								</CardTitle>
								<Button variant="ghost" size="sm" onClick={() => navigate("/department-director/notifications")}>
									View All
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-64">
								<div className="space-y-2">
									{mockAlerts.map((alert) => (
										<div
											key={alert.id}
											className={`p-3 rounded-lg border ${
												alert.type === "urgent"
													? "border-red-200 bg-red-50"
													: alert.type === "warning"
														? "border-yellow-200 bg-yellow-50"
														: "border-blue-200 bg-blue-50"
											}`}
										>
											<div className="flex items-start gap-2">
												<Icon
													icon={
														alert.type === "urgent"
															? "solar:danger-triangle-bold-duotone"
															: alert.type === "warning"
																? "solar:shield-warning-bold-duotone"
																: "solar:info-circle-bold-duotone"
													}
													size={16}
													className={
														alert.type === "urgent"
															? "text-red-600"
															: alert.type === "warning"
																? "text-yellow-600"
																: "text-blue-600"
													}
												/>
												<div className="flex-1">
													<Text className="text-sm">{alert.message}</Text>
													<Text variant="body2" className="text-xs text-muted-foreground mt-1">
														{alert.time}
													</Text>
												</div>
											</div>
										</div>
									))}
								</div>
							</ScrollArea>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}
