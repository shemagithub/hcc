import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useStaffInfo } from "@/store/staffStore";
import { useNavigate } from "react-router";
import { useState, useEffect, useCallback } from "react";
import { Progress } from "@/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { ScrollArea } from "@/ui/scroll-area";
import { toast } from "sonner";
import financeProjectService, { type DashboardData } from "@/api/services/financeProjectService";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";

export default function FinanceProjectDashboard() {
	const staff = useStaffInfo();
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [staffInfo, setStaffInfo] = useState<any>(staff);
	const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
	const [loading, setLoading] = useState(true);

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

	const loadDashboardData = useCallback(async () => {
		try {
			setLoading(true);
			const data = await financeProjectService.getDashboard();
			setDashboardData(data);
		} catch (error: any) {
			console.error("Error loading dashboard data:", error);
			toast.error(error.message || "Failed to load dashboard data");
		} finally {
			setLoading(false);
		}
	}, []);

	useDashboardRefresh(loadDashboardData);

	if (loading) {
		return (
			<div className="flex items-center justify-center h-64">
				<Text>Loading dashboard...</Text>
			</div>
		);
	}

	if (!dashboardData) {
		return (
			<div className="flex items-center justify-center h-64">
				<Text>No data available</Text>
			</div>
		);
	}

	const { projects, expenseCategories, recentExpenses, pendingPayments, costByPhase, stats } = dashboardData;
	const totalProjects = stats.totalProjects;
	const totalBudget = stats.totalBudget;
	const totalActual = stats.totalActual;
	const costVariance = stats.costVariance;
	const costVariancePercent = stats.costVariancePercent;
	const transportFuelCost = stats.transportFuelCost;
	const pendingPaymentsCount = stats.pendingPaymentsCount;
	const unapprovedExpenses = stats.unapprovedExpenses;

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Financial Overview</h1>
					<Text className="text-gray-600 mt-1">
						Welcome back, {staffInfo?.firstName || staff?.firstName || "User"}{" "}
						{staffInfo?.lastName || staff?.lastName || ""} • Project implementation finance
					</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="secondary" className="bg-green-100 text-green-800">
						<Icon icon="solar:user-id-bold-duotone" size={16} className="mr-1" />
						{staffInfo?.role || staff?.role || "FinanceProject"}
					</Badge>
					<Badge variant="outline" className="bg-green-50 text-green-800">
						<Icon icon="solar:dollar-bold-duotone" size={16} className="mr-1" />
						Project-Focused Finance
					</Badge>
					<Button variant="outline" onClick={() => navigate(portalPath(portalBase, "/collaboration/messenger"))}>
						<Icon icon="solar:chat-round-dots-bold-duotone" size={16} className="mr-2" />
						Messenger
					</Button>
				</div>
			</div>

			{/* Key KPI Cards */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Assigned Projects</CardTitle>
						<Icon icon="solar:folder-open-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{totalProjects}</div>
						<Text variant="body2" className="text-muted-foreground">
							Active projects
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Budget</CardTitle>
						<Icon icon="solar:dollar-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">${(totalBudget / 1000).toFixed(0)}K</div>
						<Text variant="body2" className="text-muted-foreground">
							All projects
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Actual Spend</CardTitle>
						<Icon icon="solar:wallet-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">${(totalActual / 1000).toFixed(0)}K</div>
						<Text variant="body2" className="text-muted-foreground">
							Total expenditure
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Cost Variance</CardTitle>
						<Icon
							icon="solar:chart-2-bold-duotone"
							size={20}
							className={costVariance > 0 ? "text-red-600" : "text-green-600"}
						/>
					</CardHeader>
					<CardContent>
						<div className={`text-2xl font-bold ${costVariance > 0 ? "text-red-600" : "text-green-600"}`}>
							{costVariance > 0 ? "+" : ""}${(Math.abs(costVariance) / 1000).toFixed(0)}K
						</div>
						<Text variant="body2" className="text-muted-foreground">
							{costVariancePercent}% {costVariance > 0 ? "over" : "under"} budget
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Pending Payments</CardTitle>
						<Icon icon="solar:card-bold-duotone" size={20} className="text-yellow-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-yellow-600">{pendingPaymentsCount}</div>
						<Text variant="body2" className="text-muted-foreground">
							Awaiting approval
						</Text>
					</CardContent>
				</Card>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{/* Project Financial Status */}
				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle>Project Financial Status</CardTitle>
							<Button variant="ghost" size="sm" onClick={() => navigate("/finance-project/projects")}>
								View All
							</Button>
						</div>
					</CardHeader>
					<CardContent>
						<div className="space-y-4">
							{projects.slice(0, 5).map((project) => {
								const spentPercent = (project.actual / project.budget) * 100;
								return (
									<div key={project.id} className="p-4 rounded-lg border">
										<div className="flex items-start justify-between mb-2">
											<div className="flex-1">
												<Text className="font-semibold text-lg">{project.name}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{project.department}
												</Text>
											</div>
											<Badge
												variant={
													project.health === "On Track"
														? "default"
														: project.health === "Warning"
															? "secondary"
															: "destructive"
												}
											>
												{project.health}
											</Badge>
										</div>
										<div className="space-y-2 mt-3">
											<div className="flex items-center justify-between text-sm">
												<span className="text-muted-foreground">Budget: ${(project.budget / 1000).toFixed(0)}K</span>
												<span className="text-muted-foreground">Actual: ${(project.actual / 1000).toFixed(0)}K</span>
											</div>
											<Progress value={spentPercent} className="h-2" />
											<div className="flex items-center justify-between text-sm">
												<span className="text-muted-foreground">
													Remaining: ${(project.remaining / 1000).toFixed(0)}K
												</span>
												<span className="font-medium">Progress: {project.progress}%</span>
											</div>
										</div>
									</div>
								);
							})}
						</div>
					</CardContent>
				</Card>

				{/* Expense Tracking Summary */}
				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle>Expenses by Category</CardTitle>
							<Button variant="ghost" size="sm" onClick={() => navigate("/finance-project/expenses")}>
								View All
							</Button>
						</div>
					</CardHeader>
					<CardContent>
						<div className="space-y-3 mb-4">
							{expenseCategories.map((category, index) => (
								<div key={index}>
									<div className="flex items-center justify-between mb-1">
										<Text className="text-sm font-medium">{category.category}</Text>
										<Text className="text-sm font-bold">${(category.amount / 1000).toFixed(0)}K</Text>
									</div>
									<Progress value={category.percentage} className="h-2" />
								</div>
							))}
						</div>
						<div className="pt-3 border-t">
							<Text variant="body2" className="text-muted-foreground mb-2">
								Recent Expenses
							</Text>
							<ScrollArea className="h-32">
								<div className="space-y-2">
									{recentExpenses.map((expense) => (
										<div key={expense.id} className="flex items-center justify-between text-sm">
											<div>
												<Text className="font-medium">{expense.project}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{expense.category}
												</Text>
											</div>
											<div className="text-right">
												<Text className="font-medium">${(expense.amount / 1000).toFixed(1)}K</Text>
												<Badge variant={expense.status === "Approved" ? "default" : "outline"} className="text-xs">
													{expense.status}
												</Badge>
											</div>
										</div>
									))}
								</div>
							</ScrollArea>
						</div>
					</CardContent>
				</Card>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{/* Payments & Commitments */}
				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle>Payments & Invoices</CardTitle>
							<Button variant="ghost" size="sm" onClick={() => navigate("/finance-project/payments")}>
								View All
							</Button>
						</div>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Project</TableHead>
									<TableHead>Supplier</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Due Date</TableHead>
									<TableHead>Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{pendingPayments.map((payment) => (
									<TableRow key={payment.id}>
										<TableCell className="font-medium">{payment.project}</TableCell>
										<TableCell>{payment.supplier}</TableCell>
										<TableCell>${(payment.amount / 1000).toFixed(1)}K</TableCell>
										<TableCell>{new Date(payment.dueDate).toLocaleDateString()}</TableCell>
										<TableCell>
											<Badge variant={payment.status === "Approved" ? "default" : "outline"}>{payment.status}</Badge>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				</Card>

				{/* Implementation Cost Monitoring */}
				<Card>
					<CardHeader>
						<CardTitle>Cost vs Progress by Phase</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="space-y-3">
							{costByPhase.map((phase, index) => (
								<div key={index} className="p-3 rounded-lg border">
									<div className="flex items-center justify-between mb-2">
										<Text className="font-medium">{phase.phase}</Text>
										<Badge variant={phase.variance > 0 ? "destructive" : "default"}>
											{phase.variance > 0 ? "+" : ""}${(Math.abs(phase.variance) / 1000).toFixed(0)}K
										</Badge>
									</div>
									<div className="flex items-center justify-between text-sm text-muted-foreground">
										<span>Budget: ${(phase.budget / 1000).toFixed(0)}K</span>
										<span>Actual: ${(phase.actual / 1000).toFixed(0)}K</span>
									</div>
								</div>
							))}
						</div>
					</CardContent>
				</Card>
			</div>

			{/* Quick Stats */}
			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Transport & Fuel Cost</CardTitle>
						<Icon icon="solar:fuel-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">${(transportFuelCost / 1000).toFixed(0)}K</div>
						<Text variant="body2" className="text-muted-foreground">
							All projects
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Unapproved Expenses</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{unapprovedExpenses}</div>
						<Text variant="body2" className="text-muted-foreground">
							Requires review
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Approval Requests</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-yellow-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-yellow-600">{pendingPaymentsCount + unapprovedExpenses}</div>
						<Text variant="body2" className="text-muted-foreground">
							Pending decisions
						</Text>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
