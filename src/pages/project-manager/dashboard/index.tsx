import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Progress } from "@/ui/progress";
import { ScrollArea } from "@/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text } from "@/ui/typography";
import projectManagerDashboardService, {
	type ProjectManagerDashboardData,
} from "@/api/services/projectManagerDashboardService";
import {
	ComparisonBarChart,
	CostDonutChart,
	GaugeChart,
	HorizontalBarChart,
	ProgressBarsChart,
} from "@/components/dashboard-charts";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";
import { useStaffInfo } from "@/store/staffStore";
import {
	ActionRequiredPanel,
	MvpKpiCard,
	MvpQuickActions,
	MvpSectionHeader,
	SystemHealthHero,
	type ActionRequiredItem,
} from "@/components/dashboard/MvpDashboardSections";

const STATUS_COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#6366f1", "#8b5cf6"];

function formatDate(value?: string) {
	if (!value) return "N/A";
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return value;
	return date.toLocaleDateString();
}

export default function ProjectManagerDashboard() {
	const staff = useStaffInfo();
	const { departmentName, departmentCode, hasDepartment } = useCurrentUserDepartment();
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [dashboard, setDashboard] = useState<ProjectManagerDashboardData | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	const loadDashboard = useCallback(async () => {
		try {
			setIsLoading(true);
			const data = await projectManagerDashboardService.getDashboard();
			setDashboard(data);
		} catch (error) {
			console.error("Error loading project manager dashboard:", error);
			toast.error("Failed to load dashboard data");
		} finally {
			setIsLoading(false);
		}
	}, []);

	useDashboardRefresh(loadDashboard);

	const stats = dashboard?.stats;
	const projects = dashboard?.projects || [];
	const tasks = dashboard?.tasks || [];
	const deliverables = dashboard?.deliverables || [];
	const risks = dashboard?.risks || [];
	const alerts = dashboard?.alerts || [];

	const goTo = (path: string) => navigate(portalPath(portalBase, path));
	const goToProject = (routeId: number | string) => navigate(portalPath(portalBase, `/implementation/${routeId}`));

	const projectStatusChart = (dashboard?.charts.projectStatus || []).map((item, index) => ({
		label: item.label,
		value: item.value,
		color: STATUS_COLORS[index % STATUS_COLORS.length],
	}));

	const taskPriorityChart = dashboard?.charts.taskPriority || [];

	const portfolioHealth = useMemo(() => {
		if (!stats) return { score: 0, level: "Fair" as const };
		const totalProjects = Math.max(stats.totalProjects || 0, 1);
		const totalTasks = Math.max((stats.completedTasks || 0) + (stats.openTasks || 0), 1);
		const onTrackProjects = Math.max((stats.activeProjects || 0) - (stats.delayedProjects || 0), 0);
		const factors = [
			(onTrackProjects / totalProjects) * 100,
			((stats.completedTasks || 0) / totalTasks) * 100,
			Math.max(0, 100 - (stats.overdueTasks || 0) * 8),
			Math.max(0, 100 - (stats.activeRisks || 0) * 6),
		];
		const score = Math.round(factors.reduce((sum, value) => sum + value, 0) / factors.length);
		const level = score >= 80 ? "Excellent" : score >= 60 ? "Good" : score >= 40 ? "Fair" : "Poor";
		return { score, level };
	}, [stats]);

	const actionItems = useMemo<ActionRequiredItem[]>(() => {
		if (!stats) return [];
		const items: ActionRequiredItem[] = [];

		if ((stats.overdueTasks || 0) > 0) {
			items.push({
				id: "overdue-tasks",
				title: "Overdue Tasks",
				description: "Tasks past due date on your projects",
				count: stats.overdueTasks,
				severity: "urgent",
				onClick: () => goTo("/tasks"),
			});
		}
		if ((stats.delayedProjects || 0) > 0) {
			items.push({
				id: "delayed-projects",
				title: "Delayed / On Hold",
				description: "Projects needing schedule recovery",
				count: stats.delayedProjects,
				severity: "urgent",
				onClick: () => goTo("/projects"),
			});
		}
		if ((stats.pendingApprovals || 0) > 0) {
			items.push({
				id: "pending-deliverables",
				title: "Pending Deliverable Reviews",
				description: "Deliverables waiting for your approval",
				count: stats.pendingApprovals,
				severity: "warning",
				onClick: () => goTo("/deliverables"),
			});
		}
		if ((stats.pendingWorkReports || 0) > 0) {
			items.push({
				id: "work-reports",
				title: "Work Reports to Review",
				description: "Team reports awaiting review",
				count: stats.pendingWorkReports,
				severity: "warning",
				onClick: () => goTo("/reports"),
			});
		}
		if ((stats.activeRisks || 0) > 0) {
			items.push({
				id: "active-risks",
				title: "Active Risks",
				description: `${stats.activeIssues || 0} related open issues`,
				count: stats.activeRisks,
				severity: "warning",
				onClick: () => goTo("/risks"),
			});
		}
		if ((stats.alertCount || 0) > 0) {
			items.push({
				id: "alerts",
				title: "Notifications",
				description: "Unread alerts on your portfolio",
				count: stats.alertCount,
				severity: "info",
				onClick: () => goTo("/notifications"),
			});
		}
		return items;
	}, [stats, goTo]);

	const quickActions = [
		{
			title: "Implementation",
			description: "Active delivery",
			icon: "solar:rocket-2-bold-duotone",
			color: "bg-blue-500",
			onClick: () => goTo("/implementation"),
		},
		{
			title: "My Projects",
			description: "Portfolio list",
			icon: "solar:folder-open-bold-duotone",
			color: "bg-indigo-500",
			onClick: () => goTo("/projects"),
		},
		{
			title: "Tasks",
			description: "Task oversight",
			icon: "solar:checklist-bold-duotone",
			color: "bg-emerald-500",
			onClick: () => goTo("/tasks"),
		},
		{
			title: "Team",
			description: "Assign & manage",
			icon: "solar:users-group-rounded-bold-duotone",
			color: "bg-violet-500",
			onClick: () => goTo("/team"),
		},
		{
			title: "Deliverables",
			description: "Review submissions",
			icon: "solar:document-text-bold-duotone",
			color: "bg-amber-500",
			onClick: () => goTo("/deliverables"),
		},
		{
			title: "Messenger",
			description: "Team chat",
			icon: "solar:chat-round-dots-bold-duotone",
			color: "bg-cyan-500",
			onClick: () => goTo("/collaboration/messenger"),
		},
	];

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Project Manager Dashboard</h1>
					<Text className="text-gray-600 mt-1">
						Welcome back, {staff?.firstName || "Manager"} {staff?.lastName || ""} • Live project execution overview
					</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="secondary" className="bg-blue-100 text-blue-800">
						<Icon icon="solar:user-id-bold-duotone" size={16} className="mr-1" />
						{staff?.role || "Project Manager"}
					</Badge>
					{hasDepartment && departmentName && (
						<Badge variant="outline" className="bg-blue-50 text-blue-800">
							<Icon icon="solar:buildings-bold-duotone" size={16} className="mr-1" />
							{departmentName} {departmentCode ? `(${departmentCode})` : ""}
						</Badge>
					)}
					<Button variant="outline" onClick={() => goTo("/collaboration/messenger")}>
						<Icon icon="solar:chat-round-dots-bold-duotone" size={16} className="mr-2" />
						Messenger
					</Button>
				</div>
			</div>

			{isLoading && !dashboard ? (
				<div className="py-16 text-center text-muted-foreground">
					<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin mx-auto mb-2" />
					Loading dashboard...
				</div>
			) : (
				<>
					<SystemHealthHero
						title="Portfolio Health"
						subtitle="On-time projects, task completion, overdue work, and open risks combined."
						score={portfolioHealth.score}
						level={portfolioHealth.level}
						factors={[
							{
								label: "On Track",
								value: stats
									? Math.max(
											0,
											(((stats.activeProjects || 0) - (stats.delayedProjects || 0)) /
												Math.max(stats.totalProjects || 1, 1)) *
												100,
										)
									: 0,
							},
							{
								label: "Tasks Done",
								value: stats
									? ((stats.completedTasks || 0) / Math.max((stats.completedTasks || 0) + (stats.openTasks || 0), 1)) *
										100
									: 0,
							},
							{ label: "Low Overdue", value: stats ? Math.max(0, 100 - (stats.overdueTasks || 0) * 8) : 0 },
							{ label: "Low Risk", value: stats ? Math.max(0, 100 - (stats.activeRisks || 0) * 6) : 0 },
						]}
					/>

					<div className="grid gap-6 lg:grid-cols-5">
						<div className="lg:col-span-2">
							<ActionRequiredPanel items={actionItems} />
						</div>
						<div className="lg:col-span-3">
							<MvpQuickActions title="Quick Actions" actions={quickActions} columns={3} />
						</div>
					</div>

					<MvpSectionHeader title="Today's Priorities" description="Counts that usually need action first." />

					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
						<MvpKpiCard
							label="Active Projects"
							value={stats?.activeProjects || 0}
							subtitle={`of ${stats?.totalProjects || 0} total`}
							icon="solar:folder-open-bold-duotone"
							iconClassName="text-blue-600"
							valueClassName="text-blue-600"
							onClick={() => goTo("/projects")}
						/>
						<MvpKpiCard
							label="Delayed / On Hold"
							value={stats?.delayedProjects || 0}
							subtitle="Requires attention"
							icon="solar:clock-circle-bold-duotone"
							iconClassName="text-red-600"
							valueClassName="text-red-600"
							highlight={(stats?.delayedProjects || 0) > 0}
							onClick={() => goTo("/projects")}
						/>
						<MvpKpiCard
							label="Pending Approvals"
							value={stats?.pendingApprovals || 0}
							subtitle="Deliverables to review"
							icon="solar:document-text-bold-duotone"
							iconClassName="text-orange-600"
							valueClassName="text-orange-600"
							highlight={(stats?.pendingApprovals || 0) > 0}
							onClick={() => goTo("/deliverables")}
						/>
						<MvpKpiCard
							label="Overdue Tasks"
							value={stats?.overdueTasks || 0}
							subtitle={`${stats?.openTasks || 0} open tasks`}
							icon="solar:danger-triangle-bold-duotone"
							iconClassName="text-red-600"
							valueClassName="text-red-600"
							highlight={(stats?.overdueTasks || 0) > 0}
							onClick={() => goTo("/tasks")}
						/>
						<MvpKpiCard
							label="Active Risks"
							value={stats?.activeRisks || 0}
							subtitle={`${stats?.activeIssues || 0} open issues`}
							icon="solar:shield-warning-bold-duotone"
							iconClassName="text-yellow-600"
							valueClassName="text-yellow-600"
							highlight={(stats?.activeRisks || 0) > 0}
							onClick={() => goTo("/risks")}
						/>
						<MvpKpiCard
							label="Avg Progress"
							value={`${stats?.averageProgress || 0}%`}
							subtitle={`${stats?.alertCount || 0} alerts`}
							icon="solar:chart-2-bold-duotone"
							iconClassName="text-purple-600"
							onClick={() => goTo("/notifications")}
						/>
					</div>

					<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
						<div className="lg:col-span-2 space-y-6">
							<Card>
								<CardHeader>
									<div className="flex items-center justify-between">
										<CardTitle className="flex items-center gap-2">
											<Icon icon="solar:folder-open-bold-duotone" size={20} />
											My Projects
										</CardTitle>
										<Button variant="outline" size="sm" onClick={() => goTo("/projects")}>
											View All
										</Button>
									</div>
								</CardHeader>
								<CardContent>
									{projects.length === 0 ? (
										<Text className="text-muted-foreground">No projects assigned yet.</Text>
									) : (
										<div className="space-y-4">
											{projects.map((project) => (
												<button
													key={project.dbId || project.id}
													type="button"
													className="w-full text-left p-4 rounded-lg border hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
													onClick={() => goToProject(project.routeId)}
												>
													<div className="flex items-start justify-between mb-3">
														<div className="flex-1">
															<div className="flex items-center gap-2 mb-1 flex-wrap">
																<Text className="font-semibold">{project.name}</Text>
																<Badge variant="outline">{project.statusLabel}</Badge>
															</div>
															<Text variant="body2" className="text-muted-foreground mb-2">
																Client: {project.client || "N/A"}
															</Text>
															<Progress value={project.progress} className="h-2" />
															<Text variant="body2" className="text-muted-foreground mt-1">
																{project.progress}% completed • Due {formatDate(project.endDate)}
															</Text>
														</div>
													</div>
												</button>
											))}
										</div>
									)}
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<div className="flex items-center justify-between">
										<CardTitle className="flex items-center gap-2">
											<Icon icon="solar:checklist-bold-duotone" size={20} />
											Task Oversight
										</CardTitle>
										<Button variant="outline" size="sm" onClick={() => goTo("/tasks")}>
											View All
										</Button>
									</div>
								</CardHeader>
								<CardContent>
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Task</TableHead>
												<TableHead>Project</TableHead>
												<TableHead>Assignee</TableHead>
												<TableHead>Due Date</TableHead>
												<TableHead>Status</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{tasks.length === 0 ? (
												<TableRow>
													<TableCell colSpan={5} className="text-muted-foreground">
														No open tasks
													</TableCell>
												</TableRow>
											) : (
												tasks.map((task) => (
													<TableRow
														key={task.dbId || task.id}
														className="cursor-pointer"
														onClick={() => goTo("/tasks")}
													>
														<TableCell className="font-medium">{task.title}</TableCell>
														<TableCell>{task.projectName}</TableCell>
														<TableCell>{task.assignee}</TableCell>
														<TableCell>{formatDate(task.dueDate)}</TableCell>
														<TableCell>
															<Badge variant={task.isOverdue ? "destructive" : "secondary"}>{task.statusLabel}</Badge>
														</TableCell>
													</TableRow>
												))
											)}
										</TableBody>
									</Table>
								</CardContent>
							</Card>
						</div>

						<div className="space-y-6">
							<ProgressBarsChart
								title="Project Progress"
								sections={(dashboard?.charts.progressTrend || []).map((item) => ({
									label: item.label,
									current: item.value,
									target: 100,
									unit: "%",
									showTarget: true,
								}))}
							/>

							<Card>
								<CardHeader>
									<div className="flex items-center justify-between">
										<CardTitle className="flex items-center gap-2">
											<Icon icon="solar:document-text-bold-duotone" size={20} />
											Pending Deliverables
										</CardTitle>
										<Button variant="outline" size="sm" onClick={() => goTo("/deliverables")}>
											View All
										</Button>
									</div>
								</CardHeader>
								<CardContent>
									<div className="space-y-3">
										{deliverables.length === 0 ? (
											<Text className="text-muted-foreground">No deliverables pending review.</Text>
										) : (
											deliverables.map((item) => (
												<button
													key={item.dbId || item.id}
													type="button"
													className="w-full text-left p-3 rounded-lg border hover:border-orange-300"
													onClick={() => goTo("/deliverables")}
												>
													<Text className="font-medium text-sm">{item.title}</Text>
													<Text variant="body2" className="text-muted-foreground">
														{item.projectName}
													</Text>
													<Text variant="body2" className="text-xs text-muted-foreground mt-1">
														{item.statusLabel} • {formatDate(item.submissionDate)}
													</Text>
												</button>
											))
										)}
									</div>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<div className="flex items-center justify-between">
										<CardTitle className="flex items-center gap-2">
											<Icon icon="solar:shield-warning-bold-duotone" size={20} />
											Risks & Issues
										</CardTitle>
										<Button variant="outline" size="sm" onClick={() => goTo("/risks")}>
											View All
										</Button>
									</div>
								</CardHeader>
								<CardContent>
									<div className="space-y-3">
										{risks.length === 0 ? (
											<Text className="text-muted-foreground">No active risks.</Text>
										) : (
											risks.map((risk) => (
												<button
													key={risk.dbId || risk.id}
													type="button"
													className="w-full text-left p-3 rounded-lg border border-yellow-200 bg-yellow-50 hover:border-yellow-300"
													onClick={() => goTo("/risks")}
												>
													<div className="flex items-start justify-between mb-1 gap-2">
														<Text className="font-medium text-sm">{risk.title}</Text>
														<Badge
															variant={
																risk.severity === "high" || risk.severity === "critical" ? "destructive" : "secondary"
															}
														>
															{risk.severity}
														</Badge>
													</div>
													<Text variant="body2" className="text-muted-foreground">
														{risk.projectName} • {risk.statusLabel}
													</Text>
												</button>
											))
										)}
									</div>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<div className="flex items-center justify-between">
										<CardTitle className="flex items-center gap-2">
											<Icon icon="solar:bell-bing-bold-duotone" size={20} />
											Alerts
										</CardTitle>
										<Button variant="ghost" size="sm" onClick={() => goTo("/notifications")}>
											View All
										</Button>
									</div>
								</CardHeader>
								<CardContent>
									<ScrollArea className="h-48">
										<div className="space-y-2">
											{alerts.length === 0 ? (
												<Text className="text-muted-foreground">No alerts right now.</Text>
											) : (
												alerts.map((alert) => (
													<button
														key={alert.id}
														type="button"
														className={`w-full text-left p-3 rounded-lg border ${
															alert.type === "urgent"
																? "border-red-200 bg-red-50"
																: alert.type === "warning"
																	? "border-yellow-200 bg-yellow-50"
																	: "border-blue-200 bg-blue-50"
														}`}
														onClick={() => alert.link && goTo(alert.link)}
													>
														<Text className="text-sm">{alert.message}</Text>
														{alert.time && (
															<Text variant="body2" className="text-xs text-muted-foreground mt-1">
																{formatDate(alert.time)}
															</Text>
														)}
													</button>
												))
											)}
										</div>
									</ScrollArea>
								</CardContent>
							</Card>
						</div>
					</div>

					<MvpSectionHeader title="Analytics" description="Charts for deeper portfolio insight." />

					<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
						<CostDonutChart
							title="Project Status"
							total={stats?.totalProjects || 0}
							data={
								projectStatusChart.length > 0 ? projectStatusChart : [{ label: "No Data", value: 1, color: "#d1d5db" }]
							}
							currency=""
						/>
						<ComparisonBarChart
							title="Task Completion"
							period1={{ label: "Completed", value: stats?.completedTasks || 0 }}
							period2={{ label: "Open", value: stats?.openTasks || 0 }}
							currency=""
							showPercentage={false}
						/>
						<HorizontalBarChart
							title="Tasks by Priority"
							data={taskPriorityChart.length > 0 ? taskPriorityChart : [{ label: "None", value: 0 }]}
							unit="tasks"
							color="#3b82f6"
						/>
						<GaugeChart
							title="Average Progress"
							value={stats?.averageProgress || 0}
							maxValue={100}
							unit="%"
							color="#3b82f6"
						/>
					</div>
				</>
			)}
		</div>
	);
}
