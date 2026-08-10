import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useStaffInfo } from "@/store/staffStore";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { ScrollArea } from "@/ui/scroll-area";
import { Progress } from "@/ui/progress";
import { toast } from "sonner";
import financeService, { type FinanceDashboardData } from "@/api/services/financeService";
import {
	ActionRequiredPanel,
	MvpKpiCard,
	MvpQuickActions,
	MvpSectionHeader,
	SystemHealthHero,
	type ActionRequiredItem,
} from "@/components/dashboard/MvpDashboardSections";
import {
	CostDonutChart,
	ComparisonBarChart,
	HorizontalBarChart,
	UsageAreaChart,
	GaugeChart,
	ProgressBarsChart,
} from "@/components/dashboard-charts";

export default function FinanceDashboard() {
	const staff = useStaffInfo();
	const { departmentId, departmentName, departmentCode, hasDepartment } = useCurrentUserDepartment();
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [isLoading, setIsLoading] = useState(true);
	const [dashboard, setDashboard] = useState<FinanceDashboardData | null>(null);

	useEffect(() => {
		void loadDashboardData();
	}, [departmentId]);

	const loadDashboardData = async () => {
		try {
			setIsLoading(true);
			const response = await financeService.getDashboard(hasDepartment && departmentId ? { departmentId } : undefined);
			setDashboard(response.data);
		} catch (error: unknown) {
			console.error("Error loading dashboard data:", error);
			toast.error(error instanceof Error ? error.message : "Failed to load dashboard data");
			setDashboard(null);
		} finally {
			setIsLoading(false);
		}
	};

	const stats = dashboard?.stats;
	const topProjects = useMemo(() => (dashboard?.projects || []).slice(0, 8), [dashboard?.projects]);

	const categoryChartData = useMemo(
		() =>
			(dashboard?.expenseCategories || []).slice(0, 5).map((row, index) => ({
				label: row.category,
				value: row.amount,
				color: ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444"][index % 5],
			})),
		[dashboard?.expenseCategories],
	);

	const monthlyComparison = useMemo(() => {
		const revenue = dashboard?.monthlyRevenue || [];
		const expenses = dashboard?.monthlyExpenses || [];
		if (revenue.length < 2) {
			return {
				period1: { label: "Expenses", value: stats?.totalExpenses || 0 },
				period2: { label: "Revenue", value: stats?.totalRevenue || 0 },
			};
		}
		const last = revenue[revenue.length - 1]?.value || 0;
		const prev = revenue[revenue.length - 2]?.value || 0;
		const lastExp = expenses[expenses.length - 1]?.value || 0;
		const prevExp = expenses[expenses.length - 2]?.value || 0;
		return {
			period1: { label: revenue[revenue.length - 2]?.label || "Previous", value: prev - prevExp },
			period2: { label: revenue[revenue.length - 1]?.label || "Current", value: last - lastExp },
		};
	}, [dashboard?.monthlyRevenue, dashboard?.monthlyExpenses, stats?.totalExpenses, stats?.totalRevenue]);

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

	const formatTimeAgo = (dateString?: string) => {
		if (!dateString) return "N/A";
		try {
			const date = new Date(dateString);
			const now = new Date();
			const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
			if (diffInSeconds < 60) return `${diffInSeconds}s ago`;
			if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
			if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
			if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
			return formatDate(dateString);
		} catch {
			return dateString;
		}
	};

	const getStatusBadgeVariant = (status?: string) => {
		if (!status) return "secondary";
		const statusMap: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
			paid: "default",
			sent: "secondary",
			draft: "outline",
			overdue: "destructive",
			cancelled: "outline",
			approved: "default",
			pending: "secondary",
			rejected: "destructive",
		};
		return statusMap[status] || "secondary";
	};

	const currencySymbol =
		formatCurrency(0)
			.replace(/[\d.,]/g, "")
			.trim() || "$";

	const financeHealth = useMemo(() => {
		const utilization = Number(stats?.budgetUtilization || 0);
		const margin = Number(stats?.profitMargin || 0);
		const pending = stats?.pendingExpenses || 0;
		const score = Math.round(
			Math.max(0, 100 - utilization * 0.35) * 0.4 +
				Math.max(0, Math.min(margin, 100)) * 0.35 +
				Math.max(0, 100 - pending * 5) * 0.25,
		);
		const level = score >= 80 ? "Excellent" : score >= 60 ? "Good" : score >= 40 ? "Fair" : "Poor";
		return { score, level, utilization };
	}, [stats]);

	const financeActions = useMemo<ActionRequiredItem[]>(() => {
		const items: ActionRequiredItem[] = [];
		if ((stats?.pendingExpenses || 0) > 0) {
			items.push({
				id: "pending-expenses",
				title: "Pending Expense Approvals",
				description: "Expenses waiting for finance review",
				count: stats?.pendingExpenses,
				severity: "warning",
				onClick: () => navigate("/finance/expenses"),
			});
		}
		if ((stats?.pendingInvoices || 0) > 0) {
			items.push({
				id: "pending-invoices",
				title: "Unpaid Invoices",
				description: "Invoices awaiting payment",
				count: stats?.pendingInvoices,
				severity: "warning",
				onClick: () => navigate("/finance/invoices"),
			});
		}
		if (financeHealth.utilization > 90) {
			items.push({
				id: "budget-pressure",
				title: "High Budget Utilization",
				description: `${financeHealth.utilization}% of project budgets used`,
				severity: "urgent",
				onClick: () => navigate("/finance/budget"),
			});
		}
		if ((stats?.netProfit || 0) < 0) {
			items.push({
				id: "negative-profit",
				title: "Negative Net Profit",
				description: "Expenses exceed revenue across tracked projects",
				severity: "urgent",
				onClick: () => navigate("/finance/budget/profit-loss"),
			});
		}
		return items;
	}, [stats, financeHealth.utilization, navigate]);

	const quickActions = [
		{
			title: "Expenses",
			description: "Review & approve",
			icon: "solar:bill-list-bold-duotone",
			color: "bg-red-500",
			onClick: () => navigate("/finance/expenses"),
		},
		{
			title: "Budget",
			description: "Utilization",
			icon: "solar:wallet-money-bold-duotone",
			color: "bg-purple-500",
			onClick: () => navigate("/finance/budget"),
		},
		{
			title: "Invoices",
			description: "Billing",
			icon: "solar:document-text-bold-duotone",
			color: "bg-blue-500",
			onClick: () => navigate("/finance/invoices"),
		},
		{
			title: "Profit / Loss",
			description: "Cross-project",
			icon: "solar:chart-2-bold-duotone",
			color: "bg-emerald-500",
			onClick: () => navigate("/finance/budget/profit-loss"),
		},
		{
			title: "Projects",
			description: "Financial view",
			icon: "solar:folder-bold-duotone",
			color: "bg-indigo-500",
			onClick: () => navigate("/finance/projects"),
		},
	];

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Finance Dashboard</h1>
					<Text className="mt-1 text-gray-600">
						Cross-project financial overview — {stats?.totalProjects || 0} projects tracked
					</Text>
					<Text className="text-sm text-muted-foreground">
						Welcome back, {staff.firstName} {staff.lastName}
					</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="secondary" className="bg-green-100 text-green-800">
						<Icon icon="solar:user-id-bold-duotone" size={16} className="mr-1" />
						{staff.role || "Finance"}
					</Badge>
					{hasDepartment && departmentName && (
						<Badge variant="outline" className="bg-green-50 text-green-800">
							<Icon icon="solar:buildings-bold-duotone" size={16} className="mr-1" />
							{departmentName} {departmentCode ? `(${departmentCode})` : ""}
						</Badge>
					)}
				</div>
			</div>

			{!isLoading && (
				<>
					<SystemHealthHero
						title="Financial Health"
						subtitle="Budget utilization, profit margin, and pending approvals across all projects."
						score={financeHealth.score}
						level={financeHealth.level}
						factors={[
							{ label: "Budget Headroom", value: Math.max(0, 100 - financeHealth.utilization) },
							{ label: "Profit Margin", value: Math.max(0, Math.min(Number(stats?.profitMargin || 0), 100)) },
							{ label: "Low Backlog", value: Math.max(0, 100 - (stats?.pendingExpenses || 0) * 5) },
						]}
					/>

					<div className="grid gap-6 lg:grid-cols-5">
						<div className="lg:col-span-2">
							<ActionRequiredPanel
								items={financeActions}
								emptyMessage="No urgent finance approvals or budget alerts."
							/>
						</div>
						<div className="lg:col-span-3">
							<MvpQuickActions title="Finance Shortcuts" actions={quickActions} columns={3} />
						</div>
					</div>

					<MvpSectionHeader title="Financial Snapshot" description="Core numbers at a glance." />
				</>
			)}

			<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
				<MvpKpiCard
					label="Total Revenue"
					value={isLoading ? "…" : formatCurrency(stats?.totalRevenue || 0)}
					subtitle={`${stats?.paidInvoices || 0} paid invoices`}
					icon="solar:chart-bold-duotone"
					iconClassName="text-green-600"
					valueClassName="text-green-600"
					onClick={() => navigate("/finance/invoices")}
				/>
				<MvpKpiCard
					label="Total Expenses"
					value={isLoading ? "…" : formatCurrency(stats?.totalExpenses || 0)}
					subtitle={`${stats?.pendingExpenses || 0} pending approvals`}
					icon="solar:chart-2-bold-duotone"
					iconClassName="text-red-600"
					valueClassName="text-red-600"
					highlight={(stats?.pendingExpenses || 0) > 0}
					onClick={() => navigate("/finance/expenses")}
				/>
				<MvpKpiCard
					label="Net Profit"
					value={isLoading ? "…" : formatCurrency(stats?.netProfit || 0)}
					subtitle={`${stats?.profitMargin || 0}% margin`}
					icon="solar:wallet-money-bold-duotone"
					iconClassName={(stats?.netProfit || 0) >= 0 ? "text-blue-600" : "text-red-600"}
					valueClassName={(stats?.netProfit || 0) >= 0 ? "text-blue-600" : "text-red-600"}
					highlight={(stats?.netProfit || 0) < 0}
					onClick={() => navigate("/finance/budget/profit-loss")}
				/>
				<MvpKpiCard
					label="Budget Utilization"
					value={isLoading ? "…" : `${stats?.budgetUtilization || 0}%`}
					subtitle={`${stats?.activeProjects || 0} active projects`}
					icon="solar:folder-bold-duotone"
					iconClassName="text-purple-600"
					valueClassName="text-purple-600"
					highlight={Number(stats?.budgetUtilization || 0) > 90}
					onClick={() => navigate("/finance/budget")}
				/>
			</div>

			<MvpSectionHeader title="Charts & Trends" description="Detailed breakdown when you need more context." />

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
				<CostDonutChart
					title="Revenue vs Expenses"
					total={(stats?.totalRevenue || 0) + (stats?.totalExpenses || 0)}
					data={[
						{ label: "Revenue", value: stats?.totalRevenue || 0, color: "#10b981" },
						{ label: "Expenses", value: stats?.totalExpenses || 0, color: "#ef4444" },
					]}
					currency={currencySymbol}
				/>

				<ComparisonBarChart
					title="Monthly Net (Revenue − Expenses)"
					period1={monthlyComparison.period1}
					period2={monthlyComparison.period2}
					currency={currencySymbol}
				/>

				<HorizontalBarChart
					title="Expense Categories (All Projects)"
					data={categoryChartData.map((row) => ({ label: row.label, value: row.value }))}
					unit={currencySymbol}
					showTopNote={categoryChartData.length > 0}
					topNoteText="Top categories from approved project expenses"
					color="#8b5cf6"
				/>

				<UsageAreaChart
					title="Revenue Trend (6 months)"
					historicalData={(dashboard?.monthlyRevenue || []).slice(0, -1).map((point) => ({
						date: point.label,
						value: point.value,
					}))}
					predictedData={(dashboard?.monthlyRevenue || []).slice(-1).map((point) => ({
						date: point.label,
						value: point.value,
					}))}
					historicalLabel="Revenue"
					predictedLabel="Latest"
					predictedValue={dashboard?.monthlyRevenue?.[dashboard.monthlyRevenue.length - 1]?.value || 0}
					unit={currencySymbol}
				/>

				<GaugeChart title="Profit Margin" value={stats?.profitMargin || 0} maxValue={100} unit="%" color="#10b981" />

				<ProgressBarsChart
					title="Budget Utilization"
					sections={[
						{
							label: "Approved Expenses",
							current: stats?.totalExpenses || 0,
							target: stats?.totalBudget || 0,
							unit: currencySymbol,
							showTarget: true,
						},
						{
							label: "Pending Payments",
							current: stats?.pendingPayments || 0,
							target: stats?.totalRevenue || 0,
							unit: currencySymbol,
							showTarget: true,
						},
					]}
				/>
			</div>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:folder-bold-duotone" size={20} />
						Project Financial Snapshot
					</CardTitle>
					<Button variant="ghost" size="sm" onClick={() => navigate("/finance/projects")}>
						View all projects
					</Button>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<Text className="text-muted-foreground">Loading project financials...</Text>
					) : topProjects.length === 0 ? (
						<Text className="text-muted-foreground">No project financial data found.</Text>
					) : (
						<div className="space-y-3">
							{topProjects.map((project) => (
								<div key={project.id} className="rounded-lg border p-4">
									<div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
										<div>
											<Text className="font-semibold">{project.name}</Text>
											<Text variant="body2" className="text-muted-foreground">
												{project.client} · Budget {formatCurrency(project.budget)} · Spent{" "}
												{formatCurrency(project.actual)}
											</Text>
										</div>
										<div className="flex items-center gap-3">
											<Badge
												variant={
													project.health === "Critical"
														? "destructive"
														: project.health === "Warning"
															? "secondary"
															: "default"
												}
											>
												{project.health}
											</Badge>
											<Text className="text-sm font-medium text-green-600">
												Profit {formatCurrency(project.profit)}
											</Text>
										</div>
									</div>
									<div className="mt-3">
										<div className="mb-1 flex justify-between text-xs text-muted-foreground">
											<span>Budget used</span>
											<span>{project.spentPercent}%</span>
										</div>
										<Progress value={Math.min(project.spentPercent, 100)} className="h-2" />
									</div>
								</div>
							))}
						</div>
					)}
				</CardContent>
			</Card>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:document-bold-duotone" size={20} />
								Recent Invoices
							</CardTitle>
							<Button variant="ghost" size="sm" onClick={() => navigate("/finance/invoices")}>
								View All
							</Button>
						</div>
					</CardHeader>
					<CardContent>
						{isLoading ? (
							<Text className="text-center text-muted-foreground">Loading invoices...</Text>
						) : (dashboard?.recentInvoices || []).length === 0 ? (
							<Text className="text-center text-muted-foreground">No invoices found</Text>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Invoice #</TableHead>
										<TableHead>Project</TableHead>
										<TableHead>Amount</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{dashboard!.recentInvoices.slice(0, 5).map((invoice) => (
										<TableRow key={invoice.id} className="cursor-pointer" onClick={() => navigate("/finance/invoices")}>
											<TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
											<TableCell>{invoice.project}</TableCell>
											<TableCell>{formatCurrency(invoice.amount)}</TableCell>
											<TableCell>
												<Badge variant={getStatusBadgeVariant(invoice.status)}>{invoice.status}</Badge>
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
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:receipt-bold-duotone" size={20} />
								Recent Expenses
							</CardTitle>
							<Button variant="ghost" size="sm" onClick={() => navigate("/finance/expenses")}>
								View All
							</Button>
						</div>
					</CardHeader>
					<CardContent>
						{isLoading ? (
							<Text className="text-center text-muted-foreground">Loading expenses...</Text>
						) : (dashboard?.recentExpenses || []).length === 0 ? (
							<Text className="text-center text-muted-foreground">No expenses found</Text>
						) : (
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Project</TableHead>
										<TableHead>Description</TableHead>
										<TableHead>Amount</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{dashboard!.recentExpenses.slice(0, 5).map((expense) => (
										<TableRow key={expense.id} className="cursor-pointer" onClick={() => navigate("/finance/expenses")}>
											<TableCell>{expense.project}</TableCell>
											<TableCell className="font-medium">{expense.description}</TableCell>
											<TableCell>{formatCurrency(expense.amount)}</TableCell>
											<TableCell>
												<Badge variant={getStatusBadgeVariant(expense.status)}>{expense.status}</Badge>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						)}
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:bell-bing-bold-duotone" size={20} />
						Recent Activity
					</CardTitle>
				</CardHeader>
				<CardContent>
					<ScrollArea className="h-64">
						<div className="space-y-3">
							{isLoading ? (
								<Text className="text-center text-muted-foreground">Loading activity...</Text>
							) : (
								<>
									{(dashboard?.recentInvoices || []).slice(0, 3).map((invoice) => (
										<div key={`inv-${invoice.id}`} className="flex items-center gap-3 rounded-lg bg-green-50 p-2">
											<Icon icon="solar:document-bold-duotone" size={20} className="text-green-600" />
											<div className="flex-1">
												<Text className="text-sm font-medium">Invoice {invoice.invoiceNumber}</Text>
												<Text variant="body2" className="text-gray-500">
													{formatCurrency(invoice.amount)} · {invoice.project}
												</Text>
											</div>
											<Text variant="body2" className="text-gray-400">
												{formatTimeAgo(invoice.date)}
											</Text>
										</div>
									))}
									{(dashboard?.recentExpenses || []).slice(0, 3).map((expense) => (
										<div key={`exp-${expense.id}`} className="flex items-center gap-3 rounded-lg bg-orange-50 p-2">
											<Icon icon="solar:receipt-bold-duotone" size={20} className="text-orange-600" />
											<div className="flex-1">
												<Text className="text-sm font-medium">{expense.description}</Text>
												<Text variant="body2" className="text-gray-500">
													{formatCurrency(expense.amount)} · {expense.project}
												</Text>
											</div>
											<Text variant="body2" className="text-gray-400">
												{formatTimeAgo(expense.date)}
											</Text>
										</div>
									))}
								</>
							)}
						</div>
					</ScrollArea>
				</CardContent>
			</Card>
		</div>
	);
}
