import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Progress } from "@/ui/progress";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import financeService, { type FinanceDashboardStats, type FinanceProjectRow } from "@/api/services/financeService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";

export default function ProjectFinancialsPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const { departmentId, hasDepartment } = useCurrentUserDepartment();
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState<FinanceDashboardStats | null>(null);
	const [projects, setProjects] = useState<FinanceProjectRow[]>([]);

	useEffect(() => {
		void loadData();
	}, [departmentId]);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const response = await financeService.getProjectsOverview(
				hasDepartment && departmentId ? { departmentId } : undefined,
			);
			setStats(response.data.stats);
			setProjects(response.data.projects || []);
		} catch (error: unknown) {
			console.error("Error loading project financials:", error);
			toast.error(error instanceof Error ? error.message : "Failed to load project financials");
			setStats(null);
			setProjects([]);
		} finally {
			setIsLoading(false);
		}
	};

	const profitMargin =
		stats && stats.totalRevenue > 0 ? Math.round((stats.totalProfit / stats.totalRevenue) * 1000) / 10 : 0;

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Project Financials</h1>
					<Text className="mt-1 text-gray-600">Live funding, spending, and profit across all projects</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/budget/profit-loss")}>
					<Icon icon="solar:chart-square-bold-duotone" size={18} className="mr-2" />
					Profit / Loss Report
				</Button>
			</div>

			<div className="grid grid-cols-1 gap-6 md:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active Projects</CardTitle>
						<Icon icon="solar:folder-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{isLoading ? "..." : stats?.activeProjects || 0}</div>
						<Text variant="body2" className="text-muted-foreground">
							{stats?.totalProjects || 0} total with financial records
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Budget</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">
							{isLoading ? "..." : formatCurrency(stats?.totalBudget || 0)}
						</div>
						<Text variant="body2" className="text-green-600">
							Allocated across projects
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Spent</CardTitle>
						<Icon icon="solar:chart-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">
							{isLoading ? "..." : formatCurrency(stats?.totalExpenses || 0)}
						</div>
						<Text variant="body2" className="text-red-600">
							{stats?.budgetUtilization || 0}% of total budget
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Net Profit</CardTitle>
						<Icon icon="solar:trend-up-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">
							{isLoading ? "..." : formatCurrency(stats?.totalProfit || 0)}
						</div>
						<Text variant="body2" className="text-purple-600">
							{profitMargin}% margin
						</Text>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:folder-bold-duotone" size={20} />
						All Projects
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<Text className="text-muted-foreground">Loading projects...</Text>
					) : projects.length === 0 ? (
						<Text className="text-muted-foreground">No project financial data available.</Text>
					) : (
						<div className="space-y-4">
							{projects.map((project) => (
								<div
									key={project.id}
									className="flex flex-col gap-4 rounded-lg border p-4 md:flex-row md:items-center md:justify-between"
								>
									<div className="flex items-center gap-4">
										<div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
											<Icon icon="solar:folder-bold-duotone" size={20} className="text-blue-600" />
										</div>
										<div>
											<Text className="font-semibold">{project.name}</Text>
											<Text variant="body2" className="text-gray-500">
												{project.client} · Budget {formatCurrency(project.budget)} · Spent{" "}
												{formatCurrency(project.actual)}
											</Text>
											<div className="mt-2 w-48">
												<Progress value={Math.min(project.spentPercent, 100)} className="h-2" />
											</div>
										</div>
									</div>
									<div className="flex items-center gap-4">
										<div className="text-right">
											<Text className={`font-semibold ${project.profit >= 0 ? "text-green-600" : "text-red-600"}`}>
												{formatCurrency(project.profit)}
											</Text>
											<Text variant="body2" className="text-gray-500">
												Profit
											</Text>
										</div>
										<Badge
											variant={
												project.health === "Critical"
													? "destructive"
													: project.health === "Warning"
														? "secondary"
														: "default"
											}
										>
											{project.spentPercent}%
										</Badge>
										<Button variant="outline" size="sm" onClick={() => navigate("/finance/budget/profit-loss")}>
											<Icon icon="solar:eye-bold-duotone" size={16} />
										</Button>
									</div>
								</div>
							))}
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
