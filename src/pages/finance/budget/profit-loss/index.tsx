import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text, Title } from "@/ui/typography";
import { Progress } from "@/ui/progress";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { toast } from "sonner";
import budgetService, { type ProfitLossProject, type ProfitLossSummary } from "@/api/services/budgetService";
import { cn } from "@/utils";

const statusOptions = ["All Status", "Planning", "In Progress", "Completed", "Overdue", "On Hold", "Cancelled"];

const timeRanges = [
	{ label: "All Time", value: "all" },
	{ label: "This Month", value: "this_month" },
	{ label: "Last 3 Months", value: "last_3_months" },
	{ label: "This Year", value: "this_year" },
	{ label: "Last Year", value: "last_year" },
] as const;

const CATEGORY_LABELS: Record<string, string> = {
	labor: "Labor & Consultants",
	materials: "Materials",
	equipment: "Equipment",
	transport: "Transport & Fuel",
	overhead: "Field & Overhead",
};

function exportProfitLossCsv(projects: ProfitLossProject[], summary: ProfitLossSummary) {
	const headers = [
		"Project",
		"Client",
		"Status",
		"Budget",
		"Actual Costs",
		"Revenue",
		"Profit/Loss",
		"Margin %",
		"Progress %",
	];
	const rows = projects.map((p) => [
		p.projectName,
		p.client,
		p.status,
		p.budget,
		p.actualCosts,
		p.revenue,
		p.profit,
		p.profitMargin,
		p.completionPercentage,
	]);
	const csv = [
		headers.join(","),
		...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
		"",
		`"Summary","","","${summary.totalBudget}","${summary.totalActualCosts}","${summary.totalRevenue}","${summary.totalProfit}","${summary.overallMargin}",""`,
	].join("\n");

	const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `profit-loss-report-${new Date().toISOString().slice(0, 10)}.csv`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export default function ProfitLossReports() {
	const { formatCurrency } = useCurrencyFormat();
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState("All Status");
	const [clientFilter, setClientFilter] = useState("All Clients");
	const [timeFilter, setTimeFilter] = useState<(typeof timeRanges)[number]["value"]>("all");
	const [showDetailedReport, setShowDetailedReport] = useState<string | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [projects, setProjects] = useState<ProfitLossProject[]>([]);
	const [summary, setSummary] = useState<ProfitLossSummary>({
		totalBudget: 0,
		totalActualCosts: 0,
		totalRevenue: 0,
		totalProfit: 0,
		overallMargin: 0,
		projectCount: 0,
	});

	const loadReport = useCallback(async () => {
		try {
			setIsLoading(true);
			const response = await budgetService.getProfitLossReport({ timeRange: timeFilter });
			if (response.success) {
				setProjects(response.data || []);
				setSummary(response.summary);
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to load profit/loss report");
		} finally {
			setIsLoading(false);
		}
	}, [timeFilter]);

	useEffect(() => {
		loadReport();
	}, [loadReport]);

	const clients = useMemo(() => {
		const unique = Array.from(new Set(projects.map((p) => p.client).filter(Boolean)));
		return ["All Clients", ...unique.sort()];
	}, [projects]);

	const filteredData = useMemo(() => {
		return projects.filter((project) => {
			const q = searchTerm.trim().toLowerCase();
			const matchesSearch =
				!q || project.projectName.toLowerCase().includes(q) || project.client.toLowerCase().includes(q);
			const matchesStatus = statusFilter === "All Status" || project.status === statusFilter;
			const matchesClient = clientFilter === "All Clients" || project.client === clientFilter;
			return matchesSearch && matchesStatus && matchesClient;
		});
	}, [projects, searchTerm, statusFilter, clientFilter]);

	const filteredSummary = useMemo(() => {
		const totalBudget = filteredData.reduce((sum, p) => sum + p.budget, 0);
		const totalActualCosts = filteredData.reduce((sum, p) => sum + p.actualCosts, 0);
		const totalRevenue = filteredData.reduce((sum, p) => sum + p.revenue, 0);
		const totalProfit = totalRevenue - totalActualCosts;
		const overallMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;
		return { totalBudget, totalActualCosts, totalRevenue, totalProfit, overallMargin };
	}, [filteredData]);

	const selectedProject = useMemo(
		() => projects.find((p) => p.id === showDetailedReport) ?? null,
		[projects, showDetailedReport],
	);

	const getStatusColor = (status: string) => {
		switch (status) {
			case "Completed":
				return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300";
			case "In Progress":
				return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
			case "Planning":
				return "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300";
			case "On Hold":
				return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300";
			case "Overdue":
				return "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300";
			case "Cancelled":
				return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
			default:
				return "bg-muted text-muted-foreground";
		}
	};

	const getProfitColor = (profit: number) => {
		if (profit > 0) return "text-emerald-600";
		if (profit < 0) return "text-red-600";
		return "text-muted-foreground";
	};

	const getMarginColor = (margin: number) => {
		if (margin > 10) return "text-emerald-600";
		if (margin > 0) return "text-blue-600";
		if (margin > -10) return "text-amber-600";
		return "text-red-600";
	};

	const handleExport = () => {
		if (filteredData.length === 0) {
			toast.error("No data to export");
			return;
		}
		exportProfitLossCsv(filteredData, {
			...summary,
			totalBudget: filteredSummary.totalBudget,
			totalActualCosts: filteredSummary.totalActualCosts,
			totalRevenue: filteredSummary.totalRevenue,
			totalProfit: filteredSummary.totalProfit,
			overallMargin: Math.round(filteredSummary.overallMargin * 10) / 10,
			projectCount: filteredData.length,
		});
		toast.success("Profit/loss report exported");
	};

	const formatDateRange = (start: string | null, end: string | null) => {
		if (!start && !end) return "—";
		if (start && end) return `${start} → ${end}`;
		return start || end || "—";
	};

	if (isLoading) {
		return (
			<div className="flex h-[50vh] items-center justify-center">
				<div className="text-center">
					<Icon icon="solar:loading-bold-duotone" size={40} className="mx-auto mb-3 animate-spin text-primary" />
					<Text className="text-muted-foreground">Loading profit/loss report...</Text>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Profit/Loss Reports
					</Title>
					<Text className="text-muted-foreground">Project profitability from approved expenses and paid invoices</Text>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" className="gap-2" onClick={loadReport}>
						<Icon icon="solar:refresh-bold-duotone" size={18} />
						Refresh
					</Button>
					<Button className="gap-2" onClick={handleExport}>
						<Icon icon="solar:download-bold-duotone" size={20} />
						Export CSV
					</Button>
				</div>
			</div>

			<Card className="border-primary/20 bg-primary/5">
				<CardContent className="flex flex-wrap items-start gap-4 p-4 text-sm">
					<div className="flex items-center gap-2">
						<Icon icon="solar:info-circle-bold-duotone" className="h-5 w-5 shrink-0 text-primary" />
						<span className="font-medium">How this report is calculated</span>
					</div>
					<div className="flex flex-wrap gap-x-6 gap-y-1 text-muted-foreground">
						<span>
							<strong className="text-foreground">Budget</strong> — revised or approved project budget
						</span>
						<span>
							<strong className="text-foreground">Costs</strong> — approved expenses
						</span>
						<span>
							<strong className="text-foreground">Revenue</strong> — paid client invoices
						</span>
						<span>
							<strong className="text-foreground">Profit</strong> — revenue minus costs
						</span>
					</div>
				</CardContent>
			</Card>

			<div className="grid grid-cols-1 gap-4 md:grid-cols-4">
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10">
								<Icon icon="solar:wallet-money-bold-duotone" size={22} className="text-blue-500" />
							</div>
							<div>
								<Text className="text-2xl font-bold">{formatCurrency(filteredSummary.totalBudget)}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Total Budget
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10">
								<Icon icon="solar:dollar-bold-duotone" size={22} className="text-orange-500" />
							</div>
							<div>
								<Text className="text-2xl font-bold">{formatCurrency(filteredSummary.totalActualCosts)}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Actual Costs
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-3">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10">
								<Icon icon="solar:chart-square-bold-duotone" size={22} className="text-emerald-500" />
							</div>
							<div>
								<Text className="text-2xl font-bold">{formatCurrency(filteredSummary.totalRevenue)}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Total Revenue
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-3">
							<div
								className={cn(
									"flex h-10 w-10 items-center justify-center rounded-xl",
									filteredSummary.totalProfit >= 0 ? "bg-emerald-500/10" : "bg-red-500/10",
								)}
							>
								<Icon
									icon="solar:chart-bold-duotone"
									size={22}
									className={filteredSummary.totalProfit >= 0 ? "text-emerald-500" : "text-red-500"}
								/>
							</div>
							<div>
								<Text className={cn("text-2xl font-bold", getProfitColor(filteredSummary.totalProfit))}>
									{formatCurrency(filteredSummary.totalProfit)}
								</Text>
								<Text variant="body2" className="text-muted-foreground">
									Profit ({filteredSummary.overallMargin.toFixed(1)}%)
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardContent className="p-4">
					<div className="flex flex-col gap-4 md:flex-row">
						<div className="relative flex-1">
							<Icon
								icon="solar:magnifer-linear"
								className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
							/>
							<Input
								placeholder="Search by project name or client..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="pl-9"
							/>
						</div>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="w-full md:w-36">
								<SelectValue placeholder="Status" />
							</SelectTrigger>
							<SelectContent>
								{statusOptions.map((status) => (
									<SelectItem key={status} value={status}>
										{status}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select value={clientFilter} onValueChange={setClientFilter}>
							<SelectTrigger className="w-full md:w-48">
								<SelectValue placeholder="Client" />
							</SelectTrigger>
							<SelectContent>
								{clients.map((client) => (
									<SelectItem key={client} value={client}>
										{client}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select value={timeFilter} onValueChange={(v) => setTimeFilter(v as typeof timeFilter)}>
							<SelectTrigger className="w-full md:w-40">
								<SelectValue placeholder="Time" />
							</SelectTrigger>
							<SelectContent>
								{timeRanges.map((time) => (
									<SelectItem key={time.value} value={time.value}>
										{time.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center justify-between gap-2">
						<span className="flex items-center gap-2">
							<Icon icon="solar:chart-bold-duotone" size={20} />
							Project Profitability ({filteredData.length})
						</span>
						<Text variant="body2" className="font-normal text-muted-foreground">
							{summary.projectCount} projects total
						</Text>
					</CardTitle>
				</CardHeader>
				<CardContent>
					{filteredData.length === 0 ? (
						<div className="flex flex-col items-center py-16 text-center">
							<Icon icon="solar:chart-square-bold-duotone" className="mb-3 h-12 w-12 text-muted-foreground" />
							<Text className="font-medium">No projects match your filters</Text>
							<Text className="mt-1 text-sm text-muted-foreground">
								Try adjusting filters or add budgets, expenses, and paid invoices for your projects.
							</Text>
						</div>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Project</TableHead>
										<TableHead>Client</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Budget vs Actual</TableHead>
										<TableHead>Revenue</TableHead>
										<TableHead>Profit/Loss</TableHead>
										<TableHead>Margin</TableHead>
										<TableHead>Progress</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredData.map((project) => {
										const budgetUsed = project.budget > 0 ? (project.actualCosts / project.budget) * 100 : 0;
										return (
											<TableRow key={project.id}>
												<TableCell>
													<div>
														<Text className="font-semibold">{project.projectName}</Text>
														<Text variant="body2" className="text-muted-foreground">
															{formatDateRange(project.startDate, project.endDate)}
														</Text>
													</div>
												</TableCell>
												<TableCell>
													<Text className="font-medium">{project.client}</Text>
												</TableCell>
												<TableCell>
													<Badge className={getStatusColor(project.status)}>{project.status}</Badge>
												</TableCell>
												<TableCell>
													<div className="min-w-[120px] space-y-1">
														<Text className="font-medium">{formatCurrency(project.actualCosts)}</Text>
														<Text variant="body2" className="text-muted-foreground">
															of {formatCurrency(project.budget)} ({budgetUsed.toFixed(0)}%)
														</Text>
														<Progress value={Math.min(budgetUsed, 100)} className="h-1.5" />
													</div>
												</TableCell>
												<TableCell>
													<Text className="font-semibold text-emerald-600">{formatCurrency(project.revenue)}</Text>
												</TableCell>
												<TableCell>
													<Text className={cn("font-semibold", getProfitColor(project.profit))}>
														{formatCurrency(project.profit)}
													</Text>
												</TableCell>
												<TableCell>
													<Text className={cn("font-medium", getMarginColor(project.profitMargin))}>
														{project.profitMargin.toFixed(1)}%
													</Text>
												</TableCell>
												<TableCell>
													<div className="space-y-1">
														<Text className="text-sm font-medium">{project.completionPercentage}%</Text>
														<Progress value={project.completionPercentage} className="h-1.5 w-20" />
													</div>
												</TableCell>
												<TableCell className="text-right">
													<Button
														variant="ghost"
														size="sm"
														title="View details"
														onClick={() => setShowDetailedReport(project.id)}
													>
														<Icon icon="solar:eye-bold-duotone" size={16} />
													</Button>
												</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>

			{selectedProject && (
				<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
					<Card className="flex max-h-[90vh] w-full max-w-4xl flex-col gap-0 overflow-hidden py-0 shadow-2xl">
						<CardHeader className="shrink-0 border-b bg-gradient-to-r from-primary/10 to-transparent">
							<CardTitle className="flex items-center justify-between gap-4">
								<div>
									<span className="block">{selectedProject.projectName}</span>
									<Text variant="body2" className="mt-1 font-normal text-muted-foreground">
										{selectedProject.client} • {selectedProject.status}
									</Text>
								</div>
								<Button
									variant="ghost"
									size="sm"
									className="h-8 w-8 rounded-full"
									onClick={() => setShowDetailedReport(null)}
								>
									<Icon icon="solar:close-circle-bold-duotone" size={20} />
								</Button>
							</CardTitle>
						</CardHeader>
						<CardContent className="min-h-0 flex-1 overflow-y-auto p-6">
							<div className="space-y-6">
								<div className="grid grid-cols-1 gap-4 md:grid-cols-4">
									<Card>
										<CardContent className="p-4">
											<Text className="text-sm text-muted-foreground">Budget</Text>
											<Text className="text-xl font-bold">{formatCurrency(selectedProject.budget)}</Text>
										</CardContent>
									</Card>
									<Card>
										<CardContent className="p-4">
											<Text className="text-sm text-muted-foreground">Actual Costs</Text>
											<Text className="text-xl font-bold text-orange-600">
												{formatCurrency(selectedProject.actualCosts)}
											</Text>
										</CardContent>
									</Card>
									<Card>
										<CardContent className="p-4">
											<Text className="text-sm text-muted-foreground">Revenue</Text>
											<Text className="text-xl font-bold text-emerald-600">
												{formatCurrency(selectedProject.revenue)}
											</Text>
										</CardContent>
									</Card>
									<Card>
										<CardContent className="p-4">
											<Text className="text-sm text-muted-foreground">Net Profit/Loss</Text>
											<Text className={cn("text-xl font-bold", getProfitColor(selectedProject.profit))}>
												{formatCurrency(selectedProject.profit)}
											</Text>
										</CardContent>
									</Card>
								</div>

								<div>
									<Text className="mb-4 text-lg font-semibold">Cost Category Analysis</Text>
									<div className="space-y-4">
										{Object.entries(CATEGORY_LABELS).map(([key, label]) => {
											const category = selectedProject.categories[key as keyof typeof selectedProject.categories];
											if (!category) return null;
											const variancePercent = category.budgeted > 0 ? (category.variance / category.budgeted) * 100 : 0;
											const usedPercent = category.budgeted > 0 ? (category.actual / category.budgeted) * 100 : 0;
											return (
												<div key={key} className="rounded-xl border p-4">
													<div className="mb-2 flex flex-wrap items-center justify-between gap-2">
														<Text className="font-medium">{label}</Text>
														<div className="flex items-center gap-3 text-sm">
															<span className="text-muted-foreground">
																{formatCurrency(category.actual)} / {formatCurrency(category.budgeted)}
															</span>
															<Badge
																className={
																	variancePercent >= 0 ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
																}
															>
																{variancePercent >= 0 ? "+" : ""}
																{variancePercent.toFixed(1)}% variance
															</Badge>
														</div>
													</div>
													<Progress value={Math.min(usedPercent, 100)} className="h-2" />
												</div>
											);
										})}
									</div>
								</div>

								<div className="rounded-xl bg-muted/40 p-4">
									<Text className="mb-3 font-semibold">Financial Summary</Text>
									<div className="space-y-2 text-sm">
										<div className="flex justify-between">
											<span>Total Revenue</span>
											<span className="font-semibold text-emerald-600">{formatCurrency(selectedProject.revenue)}</span>
										</div>
										<div className="flex justify-between">
											<span>Total Costs</span>
											<span className="font-semibold text-orange-600">
												{formatCurrency(selectedProject.actualCosts)}
											</span>
										</div>
										<div className="flex justify-between border-t pt-2">
											<span className="font-semibold">Net Profit/Loss</span>
											<span className={cn("font-semibold", getProfitColor(selectedProject.profit))}>
												{formatCurrency(selectedProject.profit)}
											</span>
										</div>
										<div className="flex justify-between">
											<span>Profit Margin</span>
											<span className={cn("font-semibold", getMarginColor(selectedProject.profitMargin))}>
												{selectedProject.profitMargin.toFixed(1)}%
											</span>
										</div>
										{selectedProject.lastUpdated && (
											<div className="flex justify-between pt-1 text-muted-foreground">
												<span>Last updated</span>
												<span>{selectedProject.lastUpdated}</span>
											</div>
										)}
									</div>
								</div>
							</div>
						</CardContent>
						<div className="flex shrink-0 justify-end gap-2 border-t p-4">
							<Button variant="outline" onClick={() => setShowDetailedReport(null)}>
								Close
							</Button>
							<Button
								onClick={() => {
									exportProfitLossCsv([selectedProject], {
										...summary,
										totalBudget: selectedProject.budget,
										totalActualCosts: selectedProject.actualCosts,
										totalRevenue: selectedProject.revenue,
										totalProfit: selectedProject.profit,
										overallMargin: selectedProject.profitMargin,
										projectCount: 1,
									});
									toast.success("Project report exported");
								}}
							>
								Export Project
							</Button>
						</div>
					</Card>
				</div>
			)}
		</div>
	);
}
