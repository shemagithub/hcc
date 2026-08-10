import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Progress } from "@/ui/progress";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { Input } from "@/ui/input";
import { toast } from "sonner";
import budgetService, { type Budget, type CreateBudgetRequest } from "@/api/services/budgetService";
import projectService from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useConfirm } from "@/components/confirm-dialog";

interface ProjectSummary {
	id: number;
	name: string;
	spent: number;
}

export default function BudgetProjectsPage() {
	const navigate = useNavigate();
	const { confirm } = useConfirm();
	const { formatCurrency } = useCurrencyFormat();

	const [budgets, setBudgets] = useState<Budget[]>([]);
	const [projects, setProjects] = useState<ProjectSummary[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [isCreating, setIsCreating] = useState(false);
	const [editingId, setEditingId] = useState<string | number | null>(null);
	const [editValue, setEditValue] = useState<string>("");
	const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);
	const [createForm, setCreateForm] = useState<CreateBudgetRequest>({
		projectId: 0,
		approvedBudget: 0,
		currency: "USD",
		fiscalYear: String(new Date().getFullYear()),
	});

	useEffect(() => {
		void loadData();
	}, []);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const [budgetResponse, projectResponse] = await Promise.all([
				budgetService.getBudgets(),
				projectService.getProjects({ limit: 1000 } as any),
			]);

			setBudgets(budgetResponse?.data || []);

			const rawProjects = Array.isArray(projectResponse?.data)
				? projectResponse.data
				: Array.isArray(projectResponse)
					? projectResponse
					: [];

			const projectData = (rawProjects || [])
				.map((p: any) => {
					const numericId = typeof p.dbId === "number" ? p.dbId : typeof p.id === "number" ? p.id : undefined;
					if (!numericId) return null;
					return {
						id: numericId,
						name: p.name,
						spent: p.spent || 0,
					} as ProjectSummary;
				})
				.filter(Boolean) as ProjectSummary[];

			setProjects(projectData);
		} catch (error: any) {
			console.error("Error loading project budgets:", error);
			toast.error(error.message || "Failed to load project budgets");
			setBudgets([]);
			setProjects([]);
		} finally {
			setIsLoading(false);
		}
	};

	const getProjectForBudget = (budget: Budget) => projects.find((p) => p.id === budget.projectId);

	const stats = useMemo(() => {
		const totalBudget = budgets.reduce((sum, b) => sum + (b.revisedBudget ?? b.approvedBudget), 0);
		const totalUtilized = budgets.reduce((sum, b) => {
			const project = getProjectForBudget(b);
			return sum + (project?.spent || 0);
		}, 0);
		const totalRemaining = totalBudget - totalUtilized;
		const atRisk = budgets.filter((b) => {
			const project = getProjectForBudget(b);
			if (!project) return false;
			const budgetAmount = b.revisedBudget ?? b.approvedBudget;
			return budgetAmount > 0 && (project.spent / budgetAmount) * 100 > 80;
		}).length;

		return {
			totalProjects: budgets.length,
			totalBudget,
			totalUtilized,
			totalRemaining,
			atRisk,
			utilizationPct: totalBudget > 0 ? (totalUtilized / totalBudget) * 100 : 0,
		};
	}, [budgets, projects]);

	const handleCreate = async () => {
		if (!createForm.projectId) {
			toast.error("Select a project for this budget");
			return;
		}

		if (createForm.approvedBudget <= 0) {
			toast.error("Approved budget must be greater than 0");
			return;
		}

		try {
			setIsCreating(true);
			await budgetService.createBudget(createForm);
			toast.success("Project budget created");
			setCreateForm({
				projectId: 0,
				approvedBudget: 0,
				currency: "USD",
				fiscalYear: String(new Date().getFullYear()),
			});
			void loadData();
		} catch (error: any) {
			console.error("Error creating budget:", error);
			toast.error(error.message || "Failed to create project budget");
		} finally {
			setIsCreating(false);
		}
	};

	const startEdit = (budget: Budget) => {
		setEditingId(budget.dbId ?? budget.id);
		setEditValue(String(budget.revisedBudget ?? budget.approvedBudget));
	};

	const saveEdit = async (budget: Budget) => {
		const value = parseFloat(editValue);
		if (Number.isNaN(value) || value <= 0) {
			toast.error("Revised budget must be greater than 0");
			return;
		}

		try {
			await budgetService.updateBudget(budget.dbId ?? budget.id, {
				revisedBudget: value,
			});
			toast.success("Budget updated");
			setEditingId(null);
			setEditValue("");
			void loadData();
		} catch (error: any) {
			console.error("Error updating budget:", error);
			toast.error(error.message || "Failed to update budget");
		}
	};

	const handleDelete = async (budget: Budget) => {
		const id = budget.dbId ?? budget.id;
		if (!id) return;

		if (!(await confirm("Delete this project budget?"))) return;

		try {
			await budgetService.deleteBudget(id);
			toast.success("Budget deleted");
			void loadData();
		} catch (error: any) {
			console.error("Error deleting budget:", error);
			toast.error(error.message || "Failed to delete budget");
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Project Budgets</h1>
					<Text className="text-gray-600 mt-1">Manage budgets for individual projects</Text>
				</div>
			</div>

			{/* Project Budget Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Projects</CardTitle>
						<Icon icon="solar:folder-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{isLoading ? "..." : stats.totalProjects}</div>
						<Text variant="body2" className="text-muted-foreground">
							Projects with budgets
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
						<Icon icon="solar:chart-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">
							{isLoading ? "..." : formatCurrency(stats.totalUtilized)}
						</div>
						<Text variant="body2" className="text-red-600">
							{stats.utilizationPct.toFixed(1)}% used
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

			{/* Create Budget */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:folder-add-bold-duotone" size={20} />
						Create Project Budget
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<div>
							<Text className="text-sm font-medium mb-1">
								Project <span className="text-xs text-muted-foreground">({projects.length} available)</span>
							</Text>
							<select
								className="w-full border rounded-md px-3 py-2 text-sm"
								value={createForm.projectId || 0}
								disabled={isLoading || projects.length === 0}
								onChange={(e) =>
									setCreateForm((prev) => ({
										...prev,
										projectId: Number(e.target.value) || 0,
									}))
								}
							>
								<option value={0}>
									{isLoading
										? "Loading projects..."
										: projects.length === 0
											? "No projects found (create from Project Management)"
											: "Select project"}
								</option>
								{projects.map((p) => {
									if (!p.id) return null;
									return (
										<option key={p.id} value={p.id}>
											{p.name}
										</option>
									);
								})}
							</select>
						</div>
						<div>
							<Text className="text-sm font-medium mb-1">Approved Budget</Text>
							<Input
								type="number"
								min="0"
								step="0.01"
								value={createForm.approvedBudget || ""}
								onChange={(e) =>
									setCreateForm((prev) => ({
										...prev,
										approvedBudget: parseFloat(e.target.value) || 0,
									}))
								}
							/>
						</div>
						<div>
							<Text className="text-sm font-medium mb-1">Fiscal Year</Text>
							<Input
								value={createForm.fiscalYear || ""}
								onChange={(e) =>
									setCreateForm((prev) => ({
										...prev,
										fiscalYear: e.target.value,
									}))
								}
							/>
						</div>
					</div>
					<div className="flex justify-end">
						<Button onClick={handleCreate} disabled={isCreating || isLoading || projects.length === 0}>
							{isCreating ? "Creating..." : "Create Budget"}
						</Button>
					</div>
				</CardContent>
			</Card>

			{/* Project Budgets List */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:folder-bold-duotone" size={20} />
						Project Budgets
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex items-center justify-center py-8">
							<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
							<Text className="ml-3">Loading project budgets...</Text>
						</div>
					) : budgets.length === 0 ? (
						<div className="flex flex-col items-center justify-center py-8">
							<Text className="text-muted-foreground">No project budgets found</Text>
						</div>
					) : (
						<div className="space-y-4">
							{budgets.map((budget) => {
								const project = getProjectForBudget(budget);
								const totalBudget = budget.revisedBudget ?? budget.approvedBudget;
								const spent = project?.spent || 0;
								const progress = totalBudget > 0 ? (spent / totalBudget) * 100 : 0;
								const isOverBudget = progress > 100;

								const idKey = budget.dbId ?? budget.id;
								const isEditing = editingId === idKey;

								return (
									<div key={idKey} className="flex items-center justify-between p-4 border rounded-lg">
										<div className="flex items-center gap-4">
											<div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
												<Icon icon="solar:folder-bold-duotone" size={20} className="text-blue-600" />
											</div>
											<div>
												<Text className="font-semibold">{project?.name || `Project ${budget.projectId}`}</Text>
												<Text variant="body2" className="text-gray-500">
													Budget: {formatCurrency(totalBudget)} • Spent: {formatCurrency(spent)}
												</Text>
												<div className="w-48 mt-2">
													<Progress value={Math.min(progress, 100)} className="h-2" />
												</div>
											</div>
										</div>
										<div className="flex items-center gap-4">
											<div className="text-right">
												<Text className={`font-semibold ${isOverBudget ? "text-red-600" : "text-green-600"}`}>
													{formatCurrency(totalBudget - spent)}
												</Text>
												<Text variant="body2" className="text-gray-500">
													{isOverBudget ? "Over Budget" : "Remaining"}
												</Text>
											</div>
											<Badge variant={isOverBudget ? "destructive" : progress > 80 ? "secondary" : "default"}>
												{progress.toFixed(1)}%
											</Badge>
											<div className="flex gap-2">
												{isEditing ? (
													<>
														<Input
															className="w-24"
															type="number"
															min="0"
															step="0.01"
															value={editValue}
															onChange={(e) => setEditValue(e.target.value)}
														/>
														<Button size="sm" variant="outline" onClick={() => saveEdit(budget)}>
															Save
														</Button>
														<Button
															size="sm"
															variant="outline"
															onClick={() => {
																setEditingId(null);
																setEditValue("");
															}}
														>
															Cancel
														</Button>
													</>
												) : (
													<>
														<Button
															variant="outline"
															size="sm"
															title="View budget planning"
															onClick={() => setSelectedBudget(budget)}
														>
															<Icon icon="solar:eye-bold-duotone" size={16} />
														</Button>
														<Button variant="outline" size="sm" title="Edit Budget" onClick={() => startEdit(budget)}>
															<Icon icon="solar:pen-bold-duotone" size={16} />
														</Button>
														<Button
															variant="destructive"
															size="sm"
															title="Delete Budget"
															onClick={() => handleDelete(budget)}
														>
															<Icon icon="solar:trash-bin-minimalistic-bold-duotone" size={16} />
														</Button>
													</>
												)}
											</div>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</CardContent>
			</Card>

			{selectedBudget && (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:pie-chart-bold-duotone" size={20} />
							<span>
								Budget planning for {getProjectForBudget(selectedBudget)?.name || `Project ${selectedBudget.projectId}`}
							</span>
						</CardTitle>
					</CardHeader>
					<CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
						<div>
							<Text className="text-sm font-medium text-muted-foreground">Approved Budget</Text>
							<Text className="text-xl font-semibold">{formatCurrency(selectedBudget.approvedBudget)}</Text>
						</div>
						<div>
							<Text className="text-sm font-medium text-muted-foreground">Revised Budget</Text>
							<Text className="text-xl font-semibold">
								{formatCurrency(selectedBudget.revisedBudget ?? selectedBudget.approvedBudget)}
							</Text>
						</div>
						<div>
							<Text className="text-sm font-medium text-muted-foreground">Fiscal Year</Text>
							<Text className="text-xl font-semibold">{selectedBudget.fiscalYear || "N/A"}</Text>
						</div>
						<div>
							<Text className="text-sm font-medium text-muted-foreground">Status</Text>
							<Text className="text-xl font-semibold">
								{(() => {
									const project = getProjectForBudget(selectedBudget);
									const totalBudget = selectedBudget.revisedBudget ?? selectedBudget.approvedBudget;
									const spent = project?.spent || 0;
									const pct = totalBudget > 0 ? (spent / totalBudget) * 100 : 0;
									if (pct > 100) return "Over budget";
									if (pct > 80) return "At risk";
									return "On track";
								})()}
							</Text>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
