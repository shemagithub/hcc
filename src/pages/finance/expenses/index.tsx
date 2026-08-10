import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Input } from "@/ui/input";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import expenseService, { type Expense } from "@/api/services/expenseService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";
import { useConfirm } from "@/components/confirm-dialog";

const statusColors = {
	draft: "secondary",
	pending: "warning",
	approved: "success",
	rejected: "destructive",
} as const;

const statusLabels = {
	draft: "Draft",
	pending: "Pending",
	approved: "Approved",
	rejected: "Rejected",
} as const;

export default function ExpensesPage() {
	const navigate = useNavigate();
	const { confirm } = useConfirm();
	const location = useLocation();
	const { formatCurrency } = useCurrencyFormat();
	const { departmentId, departmentName, hasDepartment } = useCurrentUserDepartment();
	const [expenses, setExpenses] = useState<Expense[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [searchTerm, setSearchTerm] = useState("");
	const [stats, setStats] = useState({
		total: 0,
		totalAmount: 0,
		pending: 0,
		rejected: 0,
		approvedAmount: 0,
	});

	useEffect(() => {
		loadExpenses();
	}, [location.key, departmentId, departmentName]);

	const loadExpenses = async () => {
		try {
			setIsLoading(true);

			// Build query params with department & optional category filtering
			const params: any = { limit: 1000 };

			if (hasDepartment && departmentId) {
				params.departmentId = departmentId;
			} else if (hasDepartment && departmentName) {
				params.departmentName = departmentName;
			}

			const searchParams = new URLSearchParams(location.search);
			const category = searchParams.get("category");
			if (category) {
				params.category = category;
			}

			const response = await expenseService.getExpenses(params);
			if (response.success && response.data) {
				const expensesData = Array.isArray(response.data) ? response.data : [];
				setExpenses(expensesData);
				if (response.stats) {
					setStats(response.stats);
				}
			}
		} catch (error: any) {
			console.error("Error loading expenses:", error);
			toast.error("Failed to load expenses");
			setExpenses([]);
		} finally {
			setIsLoading(false);
		}
	};

	const filteredExpenses = expenses.filter((expense) => {
		if (!searchTerm) return true;
		const search = searchTerm.toLowerCase();
		return (
			expense.description?.toLowerCase().includes(search) ||
			expense.category?.toLowerCase().includes(search) ||
			expense.projectName?.toLowerCase().includes(search) ||
			expense.vendor?.toLowerCase().includes(search) ||
			expense.id?.toLowerCase().includes(search)
		);
	});

	const calculateAverage = () => {
		if (filteredExpenses.length === 0) return 0;
		const total = filteredExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
		return total / filteredExpenses.length;
	};

	const getStatusBadgeVariant = (status?: string) => {
		if (!status) return "secondary";
		return statusColors[status as keyof typeof statusColors] || "secondary";
	};

	const handleDelete = async (expense: Expense) => {
		const id = expense.dbId ?? expense.id;
		if (id == null) return;
		if (!(await confirm("Are you sure you want to delete this expense?"))) return;

		try {
			await expenseService.deleteExpense(id);
			toast.success("Expense deleted successfully");
			void loadExpenses();
		} catch (error: any) {
			console.error("Error deleting expense:", error);
			toast.error(error.message || "Failed to delete expense");
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Expenses</h1>
					<Text className="text-gray-600 mt-1">Track and manage all business expenses</Text>
				</div>
				<div className="flex items-center gap-3">
					<Input
						placeholder="Search expenses..."
						className="w-64"
						value={searchTerm}
						onChange={(e) => setSearchTerm(e.target.value)}
					/>
					<Button onClick={() => navigate("/finance/expenses/add")}>
						<Icon icon="solar:receipt-add-bold-duotone" size={18} className="mr-2" />
						Add Expense
					</Button>
				</div>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
						<Icon icon="solar:receipt-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{formatCurrency(stats.totalAmount || 0)}</div>
						<Text variant="body2" className="text-red-600">
							{stats.total} {stats.total === 1 ? "expense" : "expenses"}
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Pending</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{stats.pending || 0}</div>
						<Text variant="body2" className="text-orange-600">
							Awaiting approval
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Approved</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{formatCurrency(stats.approvedAmount || 0)}</div>
						<Text variant="body2" className="text-green-600">
							Approved amount
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Average</CardTitle>
						<Icon icon="solar:chart-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{formatCurrency(calculateAverage())}</div>
						<Text variant="body2" className="text-purple-600">
							Per expense
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Expenses Table */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:receipt-bold-duotone" size={20} />
						All Expenses ({filteredExpenses.length})
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex items-center justify-center py-12">
							<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
							<Text className="ml-3">Loading expenses...</Text>
						</div>
					) : filteredExpenses.length === 0 ? (
						<div className="flex flex-col items-center justify-center py-12">
							<Icon icon="solar:receipt-bold-duotone" size={48} className="text-gray-400 mb-4" />
							<Text className="text-gray-500">No expenses found</Text>
							{searchTerm && (
								<Text variant="body2" className="text-gray-400 mt-2">
									Try adjusting your search criteria
								</Text>
							)}
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Expense ID</TableHead>
									<TableHead>Description</TableHead>
									<TableHead>Category</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Date</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Vendor</TableHead>
									<TableHead className="w-0 text-right">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredExpenses.map((expense) => (
									<TableRow key={expense.id || expense.dbId}>
										<TableCell className="font-medium">{expense.id || `EXP-${expense.dbId}`}</TableCell>
										<TableCell className="max-w-xs truncate" title={expense.description}>
											{expense.description}
										</TableCell>
										<TableCell>
											<Badge variant="outline">{expense.category}</Badge>
										</TableCell>
										<TableCell>{expense.projectName || "-"}</TableCell>
										<TableCell className="font-semibold text-red-600">{formatCurrency(expense.amount || 0)}</TableCell>
										<TableCell>
											{expense.expenseDate ? new Date(expense.expenseDate).toLocaleDateString() : "-"}
										</TableCell>
										<TableCell>
											<Badge variant={getStatusBadgeVariant(expense.status)}>
												{statusLabels[expense.status as keyof typeof statusLabels] || expense.status || "Unknown"}
											</Badge>
										</TableCell>
										<TableCell>{expense.vendor || "-"}</TableCell>
										<TableCell className="text-right">
											<div className="flex justify-end gap-2">
												<Button
													variant="outline"
													size="icon"
													onClick={() => navigate(`/finance/expenses/${expense.id ?? expense.dbId}`)}
												>
													<Icon icon="solar:eye-bold-duotone" size={16} />
												</Button>
												<Button
													variant="outline"
													size="icon"
													onClick={() => navigate(`/finance/expenses/${expense.id ?? expense.dbId}`)}
												>
													<Icon icon="solar:pen-bold-duotone" size={16} />
												</Button>
												<Button variant="destructive" size="icon" onClick={() => handleDelete(expense)}>
													<Icon icon="solar:trash-bin-minimalistic-bold-duotone" size={16} />
												</Button>
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
