import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import financeService, { type FinanceProjectRow } from "@/api/services/financeService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";

export default function ProjectProfitsPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const { departmentId, hasDepartment } = useCurrentUserDepartment();
	const [isLoading, setIsLoading] = useState(true);
	const [projects, setProjects] = useState<FinanceProjectRow[]>([]);
	const [totalProfit, setTotalProfit] = useState(0);
	const [margin, setMargin] = useState(0);

	useEffect(() => {
		void loadData();
	}, [departmentId]);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const response = await financeService.getProjectsOverview(
				hasDepartment && departmentId ? { departmentId } : undefined,
			);
			const rows = [...(response.data.projects || [])].sort((a, b) => b.profit - a.profit);
			setProjects(rows);
			setTotalProfit(response.data.stats.totalProfit || 0);
			setMargin(response.data.stats.profitMargin || 0);
		} catch (error: unknown) {
			toast.error(error instanceof Error ? error.message : "Failed to load profit data");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Project Profits</h1>
					<Text className="mt-1 text-gray-600">Revenue minus approved costs per project</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/budget/profit-loss")}>
					Full P&L Report
				</Button>
			</div>

			<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Total Net Profit</CardTitle>
					</CardHeader>
					<CardContent>
						<div className={`text-2xl font-bold ${totalProfit >= 0 ? "text-green-600" : "text-red-600"}`}>
							{formatCurrency(totalProfit)}
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm">Overall Margin</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{margin}%</div>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:trend-up-bold-duotone" size={20} />
						Profit by Project
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					{isLoading ? (
						<Text className="text-muted-foreground">Loading...</Text>
					) : projects.length === 0 ? (
						<Text className="text-muted-foreground">No profit data available.</Text>
					) : (
						projects.map((project) => (
							<div key={project.id} className="flex items-center justify-between rounded-lg border p-4">
								<div>
									<Text className="font-semibold">{project.name}</Text>
									<Text variant="body2" className="text-muted-foreground">
										Revenue {formatCurrency(project.revenue)} · Costs {formatCurrency(project.actual)}
									</Text>
								</div>
								<div className="flex items-center gap-3">
									<Text className={`font-bold ${project.profit >= 0 ? "text-green-600" : "text-red-600"}`}>
										{formatCurrency(project.profit)}
									</Text>
									<Badge variant={project.profit >= 0 ? "default" : "destructive"}>
										{project.revenue > 0 ? Math.round((project.profit / project.revenue) * 100) : 0}%
									</Badge>
								</div>
							</div>
						))
					)}
				</CardContent>
			</Card>
		</div>
	);
}
