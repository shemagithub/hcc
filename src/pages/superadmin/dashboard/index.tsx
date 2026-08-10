import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { useStaffInfo, useStaffSignOut } from "@/store/staffStore";
import { toast } from "sonner";
import staffService from "@/api/services/staffService";
import type { StaffUser } from "@/api/services/staffService";
import superadminDashboardService, { type SuperAdminDashboardStats } from "@/api/services/superadminDashboardService";
import {
	CostDonutChart,
	ComparisonBarChart,
	HorizontalBarChart,
	GaugeChart,
	ProgressBarsChart,
} from "@/components/dashboard-charts";
import {
	ActionRequiredPanel,
	MvpKpiCard,
	MvpQuickActions,
	MvpSectionHeader,
	SystemHealthHero,
	type ActionRequiredItem,
} from "@/components/dashboard/MvpDashboardSections";

export default function SuperAdminDashboard() {
	const navigate = useNavigate();
	const staffInfo = useStaffInfo();
	const signOut = useStaffSignOut();
	const [dashboardStats, setDashboardStats] = useState<SuperAdminDashboardStats | null>(null);
	const [recentStaff, setRecentStaff] = useState<StaffUser[]>([]);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		loadDashboardData();
	}, []);

	const loadDashboardData = async () => {
		try {
			setIsLoading(true);
			const stats = await superadminDashboardService.getDashboardStats();
			setDashboardStats(stats);

			const staffList = await staffService.getStaffList({ limit: 5 });
			setRecentStaff(staffList.data || []);
		} catch (error: any) {
			console.error("Error loading dashboard data:", error);
			toast.error(error.message || "Failed to load dashboard data");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSignOut = async () => {
		try {
			await signOut();
			navigate("/auth/login");
			toast.success("Signed out successfully");
		} catch (error) {
			console.error("Sign out error:", error);
			toast.error("Failed to sign out");
		}
	};

	const quickActions = [
		{
			title: "Manage Staff",
			description: "Users & access",
			icon: "solar:users-group-rounded-bold-duotone",
			color: "bg-blue-500",
			onClick: () => navigate("/teams/staff-users"),
		},
		{
			title: "Manage All Projects",
			description: "Phases, tasks & teams",
			icon: "solar:settings-bold-duotone",
			color: "bg-indigo-500",
			onClick: () => navigate("/projects/implementation"),
		},
		{
			title: "Finance",
			description: "Budget & expenses",
			icon: "solar:wallet-money-bold-duotone",
			color: "bg-emerald-500",
			onClick: () => navigate("/finance/dashboard"),
		},
		{
			title: "Leave Requests",
			description: "Pending approvals",
			icon: "solar:calendar-bold-duotone",
			color: "bg-amber-500",
			onClick: () => navigate("/leave/manage"),
		},
		{
			title: "System Settings",
			description: "Configuration",
			icon: "solar:settings-bold-duotone",
			color: "bg-orange-500",
			onClick: () => navigate("/settings/system"),
		},
		{
			title: "Mailbox",
			description: "Admin messages",
			icon: "solar:mailbox-bold-duotone",
			color: "bg-cyan-500",
			onClick: () => navigate("/superadmin/mailbox"),
		},
	];

	const actionItems = useMemo<ActionRequiredItem[]>(() => {
		if (!dashboardStats) return [];

		const items: ActionRequiredItem[] = [];
		const pending = dashboardStats.summary.pendingItems;

		if ((dashboardStats.projects.overdue || 0) > 0) {
			items.push({
				id: "overdue-projects",
				title: "Overdue Projects",
				description: `${dashboardStats.projects.overdue} project(s) past deadline`,
				count: dashboardStats.projects.overdue,
				severity: "urgent",
				onClick: () => navigate("/projects/implementation"),
			});
		}

		if ((dashboardStats.risks.critical || 0) > 0) {
			items.push({
				id: "critical-risks",
				title: "Critical Risks",
				description: `${dashboardStats.risks.critical} critical risk(s) need mitigation`,
				count: dashboardStats.risks.critical,
				severity: "urgent",
				onClick: () => navigate("/projects/implementation"),
			});
		}

		if ((pending.expenses || 0) > 0) {
			items.push({
				id: "pending-expenses",
				title: "Pending Expenses",
				description: "Expenses waiting for approval",
				count: pending.expenses,
				severity: "warning",
				onClick: () => navigate("/finance/expenses"),
			});
		}

		if ((pending.leaveRequests || 0) > 0) {
			items.push({
				id: "leave-requests",
				title: "Leave Requests",
				description: "Staff leave awaiting approval",
				count: pending.leaveRequests,
				severity: "warning",
				onClick: () => navigate("/leave/manage"),
			});
		}

		if ((pending.fundRequests || 0) > 0) {
			items.push({
				id: "fund-requests",
				title: "Fund Requests",
				description: "Project funding requests pending",
				count: pending.fundRequests,
				severity: "warning",
				onClick: () => navigate("/projects/fund-requests"),
			});
		}

		if ((pending.supportTickets || 0) > 0) {
			items.push({
				id: "support-tickets",
				title: "Support Tickets",
				description: "Open support tickets",
				count: pending.supportTickets,
				severity: "info",
				onClick: () => navigate("/support/help"),
			});
		}

		if ((dashboardStats.issues.open || 0) > 0) {
			items.push({
				id: "open-issues",
				title: "Open Issues",
				description: "Unresolved project issues",
				count: dashboardStats.issues.open,
				severity: "warning",
				onClick: () => navigate("/projects/implementation"),
			});
		}

		return items.slice(0, 8);
	}, [dashboardStats, navigate]);

	const healthFactors = useMemo(() => {
		const factors = dashboardStats?.summary.healthFactors;
		if (!factors) return [];
		return [
			{ label: "Active Staff", value: factors.activeStaff },
			{ label: "Project Delivery", value: factors.projectDelivery ?? factors.projectCompletion ?? 100 },
			{ label: "Task Progress", value: factors.taskProgress ?? factors.taskCompletion ?? 100 },
			{ label: "Risk Posture", value: factors.riskPosture ?? factors.riskMitigation ?? 100 },
			{ label: "Issue Resolution", value: factors.issuePosture ?? factors.issueResolution ?? 100 },
			{ label: "Backlog", value: factors.backlogHealth ?? 100 },
		];
	}, [dashboardStats]);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-center">
					<Icon icon="solar:refresh-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-4" />
					<p>Loading SuperAdmin Dashboard...</p>
				</div>
			</div>
		);
	}

	const budgetUtil = Number(dashboardStats?.summary.budgetUtilization || 0);

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">SuperAdmin Dashboard</h1>
					<p className="text-muted-foreground">
						Welcome back, {staffInfo.firstName} {staffInfo.lastName} — priority view
					</p>
				</div>
				<div className="flex items-center space-x-4">
					<div className="text-right">
						<p className="text-sm font-medium">{staffInfo.email}</p>
						<Badge variant="default" className="bg-red-500">
							SuperAdmin
						</Badge>
					</div>
					<Button variant="outline" onClick={handleSignOut}>
						<Icon icon="solar:logout-bold-duotone" className="mr-2 h-4 w-4" />
						Sign Out
					</Button>
				</div>
			</div>

			<SystemHealthHero
				score={dashboardStats?.summary.systemHealthScore || 0}
				level={dashboardStats?.summary.systemHealth || "Good"}
				factors={healthFactors}
				subtitle="Staff activity, project delivery, task completion, and risk resolution combined into one score."
			/>

			<div className="grid gap-6 lg:grid-cols-5">
				<div className="lg:col-span-2">
					<ActionRequiredPanel
						items={actionItems}
						emptyMessage="No urgent approvals or overdue items. System is running smoothly."
					/>
				</div>
				<div className="lg:col-span-3">
					<MvpQuickActions title="Go To (Most Used)" actions={quickActions} columns={3} />
				</div>
			</div>

			<MvpSectionHeader title="Key Numbers" description="The metrics that matter most for day-to-day operations." />

			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
				<MvpKpiCard
					label="Pending Actions"
					value={dashboardStats?.summary.totalPendingItems || 0}
					subtitle="Need your attention"
					icon="solar:clock-circle-bold-duotone"
					iconClassName="text-amber-600"
					valueClassName="text-amber-600"
					highlight={(dashboardStats?.summary.totalPendingItems || 0) > 0}
					onClick={() => navigate("/finance/expenses")}
				/>
				<MvpKpiCard
					label="Active Projects"
					value={dashboardStats?.projects.ongoing || 0}
					subtitle={`${dashboardStats?.projects.overdue || 0} overdue`}
					icon="solar:folder-bold-duotone"
					iconClassName="text-blue-600"
					valueClassName="text-blue-600"
					highlight={(dashboardStats?.projects.overdue || 0) > 0}
					onClick={() => navigate("/projects/implementation")}
				/>
				<MvpKpiCard
					label="Open Tasks"
					value={(dashboardStats?.tasks.pending || 0) + (dashboardStats?.tasks.inProgress || 0)}
					subtitle={`${dashboardStats?.tasks.completed || 0} completed`}
					icon="solar:checklist-bold-duotone"
					iconClassName="text-indigo-600"
					onClick={() => navigate("/projects/tasks")}
				/>
				<MvpKpiCard
					label="Active Staff"
					value={dashboardStats?.staff.active || 0}
					subtitle={`of ${dashboardStats?.staff.total || 0} total`}
					icon="solar:users-group-rounded-bold-duotone"
					onClick={() => navigate("/teams/staff-users")}
				/>
				<MvpKpiCard
					label="Budget Used"
					value={`${budgetUtil}%`}
					subtitle={`$${(dashboardStats?.finance.totalSpent || 0).toLocaleString()} spent`}
					icon="solar:wallet-money-bold-duotone"
					iconClassName={budgetUtil > 90 ? "text-red-600" : "text-emerald-600"}
					valueClassName={budgetUtil > 90 ? "text-red-600" : "text-emerald-600"}
					highlight={budgetUtil > 90}
					onClick={() => navigate("/finance/budget")}
				/>
				<MvpKpiCard
					label="Active Risks"
					value={dashboardStats?.risks.active || 0}
					subtitle={`${dashboardStats?.risks.critical || 0} critical`}
					icon="solar:danger-triangle-bold-duotone"
					iconClassName="text-red-600"
					valueClassName="text-red-600"
					highlight={(dashboardStats?.risks.critical || 0) > 0}
					onClick={() => navigate("/projects/implementation")}
				/>
			</div>

			<MvpSectionHeader
				title="Detailed Analytics"
				description="Charts and breakdowns — scroll here when you need deeper insight."
			/>

			<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
				<CostDonutChart
					title="Project Status"
					total={dashboardStats?.projects.total || 0}
					data={[
						{ label: "Ongoing", value: dashboardStats?.projects.ongoing || 0, color: "#3b82f6" },
						{ label: "Completed", value: dashboardStats?.projects.completed || 0, color: "#10b981" },
						{ label: "Planning", value: dashboardStats?.projects.planning || 0, color: "#f59e0b" },
						{ label: "On Hold", value: dashboardStats?.projects.onHold || 0, color: "#ef4444" },
					]}
					currency=""
				/>
				<CostDonutChart
					title="Task Status"
					total={dashboardStats?.tasks.total || 0}
					data={[
						{ label: "Completed", value: dashboardStats?.tasks.completed || 0, color: "#10b981" },
						{ label: "In Progress", value: dashboardStats?.tasks.inProgress || 0, color: "#3b82f6" },
						{ label: "Pending", value: dashboardStats?.tasks.pending || 0, color: "#f59e0b" },
					]}
					currency=""
				/>
				<GaugeChart
					title="System Health"
					value={dashboardStats?.summary.systemHealthScore || 0}
					maxValue={100}
					unit="%"
					color={
						(dashboardStats?.summary.systemHealthScore || 0) >= 80
							? "#10b981"
							: (dashboardStats?.summary.systemHealthScore || 0) >= 60
								? "#3b82f6"
								: (dashboardStats?.summary.systemHealthScore || 0) >= 40
									? "#f59e0b"
									: "#ef4444"
					}
				/>
				<ComparisonBarChart
					title="Financial Overview"
					period1={{ label: "Budget", value: dashboardStats?.finance.totalBudget || 0 }}
					period2={{ label: "Spent", value: dashboardStats?.finance.totalSpent || 0 }}
					currency="$"
					showPercentage={false}
				/>
				<ProgressBarsChart
					title="Budget Utilization"
					sections={[
						{
							label: "Budget Used",
							current: dashboardStats?.finance.totalSpent || 0,
							target: dashboardStats?.finance.totalBudget || 0,
							unit: "$",
							showTarget: true,
						},
					]}
				/>
				<HorizontalBarChart
					title="System Metrics"
					data={[
						{ label: "Staff", value: dashboardStats?.staff.total || 0 },
						{ label: "Projects", value: dashboardStats?.projects.total || 0 },
						{ label: "Tasks", value: dashboardStats?.tasks.total || 0 },
						{ label: "Clients", value: dashboardStats?.clients.total || 0 },
					]}
					unit="count"
					color="#3b82f6"
				/>
			</div>

			<div className="grid gap-6 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:users-group-rounded-bold-duotone" className="h-5 w-5" />
							Recent Staff
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="space-y-4">
							{recentStaff.map((staff) => (
								<div key={staff.id} className="flex items-center space-x-4">
									<Avatar>
										<AvatarImage src={staff.profileImage || staff.avatar} />
										<AvatarFallback>
											{staff.firstName[0]}
											{staff.lastName[0]}
										</AvatarFallback>
									</Avatar>
									<div className="flex-1">
										<h4 className="font-semibold">
											{staff.firstName} {staff.lastName}
										</h4>
										<p className="text-sm text-muted-foreground">{staff.position}</p>
									</div>
									<Badge variant={staff.status === "active" ? "default" : "secondary"}>{staff.status}</Badge>
								</div>
							))}
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:server-bold-duotone" className="h-5 w-5" />
							Platform Snapshot
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="grid grid-cols-2 gap-3">
							{[
								{ label: "Implementations", value: dashboardStats?.implementations.active || 0 },
								{ label: "Opportunities", value: dashboardStats?.opportunities.open || 0 },
								{ label: "Deliverables", value: dashboardStats?.deliverables.pending || 0 },
								{ label: "Departments", value: dashboardStats?.departments.total || 0 },
								{ label: "Vehicles", value: dashboardStats?.vehicles.active || 0 },
								{ label: "Unread Alerts", value: dashboardStats?.notifications.unread || 0 },
							].map((row) => (
								<div key={row.label} className="rounded-lg border px-3 py-2">
									<p className="text-xs text-muted-foreground">{row.label}</p>
									<p className="text-lg font-semibold">{row.value}</p>
								</div>
							))}
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
