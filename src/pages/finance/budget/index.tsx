import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import budgetService from "@/api/services/budgetService";
import financeService from "@/api/services/financeService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

export default function BudgetOverviewPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [budgets, setBudgets] = useState<any[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		totalBudget: 0,
		totalUtilized: 0,
		totalRemaining: 0,
		atRisk: 0,
	});

	useEffect(() => {
		loadBudgets();
	}, []);

	const loadBudgets = async () => {
		try {
			setIsLoading(true);
			const [budgetResponse, financeResponse] = await Promise.all([
				budgetService.getBudgets(),
				financeService.getDashboard(),
			]);
			const budgetsData = budgetResponse?.data || [];
			setBudgets(budgetsData);

			const financeStats = financeResponse.data.stats;
			const totalBudget = financeStats.totalBudget || budgetResponse?.stats?.totalBudget || 0;
			const totalUtilized = financeStats.totalExpenses || 0;
			const totalRemaining = totalBudget - totalUtilized;

			const atRisk = (financeResponse.data.projects || []).filter(
				(project) => project.budget > 0 && project.spentPercent > 80,
			).length;

			setStats({
				totalBudget,
				totalUtilized,
				totalRemaining,
				atRisk,
			});
		} catch (error: any) {
			console.error("Error loading budgets:", error);
			toast.error(error.message || "Failed to load budgets");
			setBudgets([]);
		} finally {
			setIsLoading(false);
		}
	};

	const utilizationPercentage = stats.totalBudget > 0 ? (stats.totalUtilized / stats.totalBudget) * 100 : 0;

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Budget Management</h1>
					<Text className="text-gray-600 mt-1">Overview of project and department budgets</Text>
				</div>
				<Button onClick={() => navigate("/finance/budget/projects")}>
					<Icon icon="solar:wallet-money-bold-duotone" size={18} className="mr-2" />
					Create Budget
				</Button>
			</div>

			{/* Summary Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Budget</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">
							{isLoading ? "..." : formatCurrency(stats.totalBudget)}
						</div>
						<Text variant="body2" className="text-green-600">
							Allocated
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Utilized</CardTitle>
						<Icon icon="solar:chart-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">
							{isLoading ? "..." : formatCurrency(stats.totalUtilized)}
						</div>
						<Text variant="body2" className="text-blue-600">
							{utilizationPercentage.toFixed(1)}% used
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Remaining</CardTitle>
						<Icon icon="solar:wallet-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">
							{isLoading ? "..." : formatCurrency(stats.totalRemaining)}
						</div>
						<Text variant="body2" className="text-purple-600">
							Available
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">At Risk</CardTitle>
						<Icon icon="solar:exclamation-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{isLoading ? "..." : stats.atRisk}</div>
						<Text variant="body2" className="text-orange-600">
							Budgets near limits
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Quick Links */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:arrow-right-up-bold-duotone" size={20} />
						Quick Access
					</CardTitle>
				</CardHeader>
				<CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
					<Button variant="outline" className="justify-start" onClick={() => navigate("/finance/budget/projects")}>
						<Icon icon="solar:folder-open-bold-duotone" size={18} className="mr-2" />
						Project Budgets
						<Badge variant="secondary" className="ml-auto">
							View
						</Badge>
					</Button>
					<Button variant="outline" className="justify-start" onClick={() => navigate("/finance/budget/departments")}>
						<Icon icon="solar:buildings-bold-duotone" size={18} className="mr-2" />
						Department Budgets
						<Badge variant="secondary" className="ml-auto">
							View
						</Badge>
					</Button>
					<Button variant="outline" className="justify-start" onClick={() => navigate("/finance/budget/analysis")}>
						<Icon icon="solar:chart-2-bold-duotone" size={18} className="mr-2" />
						Budget Analysis
						<Badge variant="secondary" className="ml-auto">
							View
						</Badge>
					</Button>
					<Button variant="outline" className="justify-start" onClick={() => navigate("/finance/budget/profit-loss")}>
						<Icon icon="solar:graph-up-bold-duotone" size={18} className="mr-2" />
						Profit/Loss Reports
						<Badge variant="secondary" className="ml-auto">
							View
						</Badge>
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
