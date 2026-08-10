import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import financeService from "@/api/services/financeService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";

export default function ProjectExpensesPage() {
	const { formatCurrency } = useCurrencyFormat();
	const { departmentId, hasDepartment } = useCurrentUserDepartment();
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState<{ totalExpenses: number; pendingExpenses: number } | null>(null);
	const [categories, setCategories] = useState<Array<{ category: string; amount: number; percentage: number }>>([]);
	const [projects, setProjects] = useState<Array<{ name: string; actual: number; client: string }>>([]);

	useEffect(() => {
		void loadData();
	}, [departmentId]);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const response = await financeService.getDashboard(hasDepartment && departmentId ? { departmentId } : undefined);
			setStats({
				totalExpenses: response.data.stats.totalExpenses,
				pendingExpenses: response.data.stats.pendingExpenses,
			});
			setCategories(response.data.expenseCategories || []);
			setProjects((response.data.projects || []).filter((p) => p.actual > 0).sort((a, b) => b.actual - a.actual));
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : "Failed to load expense data");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">Project Expenses</h1>
				<Text className="mt-1 text-gray-600">Approved spending across all projects</Text>
			</div>

			<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Total Approved Expenses</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{formatCurrency(stats?.totalExpenses || 0)}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Pending Approvals</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{stats?.pendingExpenses || 0}</div>
					</CardContent>
				</Card>
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>By Category</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						{isLoading ? (
							<Text className="text-muted-foreground">Loading...</Text>
						) : categories.length === 0 ? (
							<Text className="text-muted-foreground">No expense categories yet.</Text>
						) : (
							categories.map((row) => (
								<div key={row.category} className="flex items-center justify-between rounded border px-3 py-2">
									<Text>{row.category}</Text>
									<div className="text-right">
										<Text className="font-semibold">{formatCurrency(row.amount)}</Text>
										<Text variant="body2" className="text-muted-foreground">
											{row.percentage}%
										</Text>
									</div>
								</div>
							))
						)}
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>By Project</CardTitle>
					</CardHeader>
					<CardContent className="space-y-3">
						{isLoading ? (
							<Text className="text-muted-foreground">Loading...</Text>
						) : projects.length === 0 ? (
							<Text className="text-muted-foreground">No project expenses recorded.</Text>
						) : (
							projects.map((project) => (
								<div key={project.name} className="flex items-center justify-between rounded border px-3 py-2">
									<div>
										<Text className="font-medium">{project.name}</Text>
										<Text variant="body2" className="text-muted-foreground">
											{project.client}
										</Text>
									</div>
									<Text className="font-semibold text-red-600">{formatCurrency(project.actual)}</Text>
								</div>
							))
						)}
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
