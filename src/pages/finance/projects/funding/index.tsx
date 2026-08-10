import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Progress } from "@/ui/progress";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import financeService, { type FinanceProjectRow } from "@/api/services/financeService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";

export default function ProjectFundingPage() {
	const { formatCurrency } = useCurrencyFormat();
	const { departmentId, hasDepartment } = useCurrentUserDepartment();
	const [isLoading, setIsLoading] = useState(true);
	const [projects, setProjects] = useState<FinanceProjectRow[]>([]);
	const [totalBudget, setTotalBudget] = useState(0);

	useEffect(() => {
		void loadData();
	}, [departmentId]);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const response = await financeService.getProjectsOverview(
				hasDepartment && departmentId ? { departmentId } : undefined,
			);
			setProjects(response.data.projects || []);
			setTotalBudget(response.data.stats.totalBudget || 0);
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : "Failed to load funding data");
		} finally {
			setIsLoading(false);
		}
	};

	const allocated = projects.reduce((sum, p) => sum + p.budget, 0);
	const remaining = totalBudget - projects.reduce((sum, p) => sum + p.actual, 0);

	return (
		<div className="space-y-6">
			<div>
				<h1 className="text-3xl font-bold text-gray-900">Project Funding</h1>
				<Text className="mt-1 text-gray-600">Budget allocation across all projects</Text>
			</div>

			<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Total Budget</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{formatCurrency(totalBudget)}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Allocated</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{formatCurrency(allocated)}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Remaining (after spend)</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{formatCurrency(remaining)}</div>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:wallet-money-bold-duotone" size={20} />
						Funding by Project
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					{isLoading ? (
						<Text className="text-muted-foreground">Loading...</Text>
					) : projects.length === 0 ? (
						<Text className="text-muted-foreground">No project funding data.</Text>
					) : (
						projects.map((project) => (
							<div key={project.id} className="rounded-lg border p-4">
								<div className="flex justify-between gap-4">
									<div>
										<Text className="font-semibold">{project.name}</Text>
										<Text variant="body2" className="text-muted-foreground">
											{project.client}
										</Text>
									</div>
									<Text className="font-bold text-green-600">{formatCurrency(project.budget)}</Text>
								</div>
								<div className="mt-3">
									<div className="mb-1 flex justify-between text-xs text-muted-foreground">
										<span>Spent {formatCurrency(project.actual)}</span>
										<span>{project.spentPercent}%</span>
									</div>
									<Progress value={Math.min(project.spentPercent, 100)} className="h-2" />
								</div>
							</div>
						))
					)}
				</CardContent>
			</Card>
		</div>
	);
}
