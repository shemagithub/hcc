import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import expenseService, { type Expense, type UpdateExpenseRequest } from "@/api/services/expenseService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useConfirm } from "@/components/confirm-dialog";

const expenseCategories = [
	"Personnel",
	"Transport & Fuel",
	"Field Activities",
	"Consultants",
	"Materials",
	"Equipment",
	"Other",
] as const;

export default function ExpenseDetailsPage() {
	const { confirm } = useConfirm();
	const navigate = useNavigate();
	const params = useParams();
	const { formatCurrency } = useCurrencyFormat();

	const [expense, setExpense] = useState<Expense | null>(null);
	const [form, setForm] = useState<UpdateExpenseRequest>({});
	const [isLoading, setIsLoading] = useState(false);
	const [isSaving, setIsSaving] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);

	useEffect(() => {
		const id = params.id;
		if (!id) {
			toast.error("Missing expense id");
			navigate("/finance/expenses");
			return;
		}
		void loadExpense(id);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [params.id]);

	const loadExpense = async (id: string) => {
		try {
			setIsLoading(true);
			const response = await expenseService.getExpenseById(id);
			if (response.success && response.data) {
				setExpense(response.data);
				setForm({
					projectId: response.data.projectId ?? null,
					category: response.data.category,
					description: response.data.description,
					amount: response.data.amount,
					currency: response.data.currency,
					expenseDate: response.data.expenseDate,
					status: response.data.status,
					vendor: response.data.vendor ?? null,
					invoiceNumber: response.data.invoiceNumber ?? null,
				});
			} else {
				toast.error("Expense not found");
				navigate("/finance/expenses");
			}
		} catch (error: any) {
			console.error("Error loading expense:", error);
			toast.error(error.message || "Failed to load expense details");
			navigate("/finance/expenses");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSave = async () => {
		if (!expense?.id && !expense?.dbId) return;
		try {
			setIsSaving(true);
			const id = expense.dbId ?? expense.id!;
			const response = await expenseService.updateExpense(id, form);
			if (response.success && response.data) {
				toast.success("Expense updated successfully");
				setExpense(response.data);
			} else {
				toast.error(response.message || "Failed to update expense");
			}
		} catch (error: any) {
			console.error("Error updating expense:", error);
			toast.error(error.message || "Failed to update expense");
		} finally {
			setIsSaving(false);
		}
	};

	const handleDelete = async () => {
		if (!expense?.id && !expense?.dbId) return;
		if (!(await confirm("Are you sure you want to delete this expense?"))) return;

		try {
			setIsDeleting(true);
			const id = expense.dbId ?? expense.id!;
			await expenseService.deleteExpense(id);
			toast.success("Expense deleted successfully");
			navigate("/finance/expenses");
		} catch (error: any) {
			console.error("Error deleting expense:", error);
			toast.error(error.message || "Failed to delete expense");
		} finally {
			setIsDeleting(false);
		}
	};

	if (isLoading || !expense) {
		return (
			<div className="flex items-center justify-center h-64">
				<Text>{isLoading ? "Loading expense..." : "Expense not found"}</Text>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Expense {expense.id || expense.dbId}</h1>
					<Text className="text-gray-600 mt-1">View and update this expense, or delete it if needed</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="outline">{expense.category}</Badge>
					<Badge variant="secondary">{expense.status ? expense.status.toUpperCase() : "UNKNOWN"}</Badge>
					<Button variant="outline" onClick={() => navigate("/finance/expenses")}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Expenses
					</Button>
				</div>
			</div>

			<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
				{/* Editable form */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:receipt-edit-bold-duotone" size={20} />
							Expense Details
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-6">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<Label htmlFor="category">Category</Label>
								<Select
									value={form.category}
									onValueChange={(value) =>
										setForm((prev) => ({
											...prev,
											category: value as UpdateExpenseRequest["category"],
										}))
									}
								>
									<SelectTrigger id="category">
										<SelectValue placeholder="Select category" />
									</SelectTrigger>
									<SelectContent>
										{expenseCategories.map((category) => (
											<SelectItem key={category} value={category}>
												{category}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div>
								<Label htmlFor="amount">Amount</Label>
								<Input
									id="amount"
									type="number"
									min="0"
									step="0.01"
									value={form.amount ?? ""}
									onChange={(e) =>
										setForm((prev) => ({
											...prev,
											amount: parseFloat(e.target.value) || 0,
										}))
									}
								/>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<Label htmlFor="date">Expense Date</Label>
								<Input
									id="date"
									type="date"
									value={form.expenseDate ?? ""}
									onChange={(e) =>
										setForm((prev) => ({
											...prev,
											expenseDate: e.target.value,
										}))
									}
								/>
							</div>
							<div>
								<Label htmlFor="status">Status</Label>
								<Select
									value={form.status}
									onValueChange={(value) =>
										setForm((prev) => ({
											...prev,
											status: value as UpdateExpenseRequest["status"],
										}))
									}
								>
									<SelectTrigger id="status">
										<SelectValue placeholder="Select status" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="draft">Draft</SelectItem>
										<SelectItem value="pending">Pending</SelectItem>
										<SelectItem value="approved">Approved</SelectItem>
										<SelectItem value="rejected">Rejected</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>

						<div>
							<Label htmlFor="vendor">Vendor</Label>
							<Input
								id="vendor"
								value={form.vendor ?? ""}
								onChange={(e) =>
									setForm((prev) => ({
										...prev,
										vendor: e.target.value || null,
									}))
								}
								placeholder="Vendor name"
							/>
						</div>

						<div>
							<Label htmlFor="invoiceNumber">Invoice Number</Label>
							<Input
								id="invoiceNumber"
								value={form.invoiceNumber ?? ""}
								onChange={(e) =>
									setForm((prev) => ({
										...prev,
										invoiceNumber: e.target.value || null,
									}))
								}
								placeholder="Optional invoice reference"
							/>
						</div>

						<div>
							<Label htmlFor="description">Description</Label>
							<Textarea
								id="description"
								value={form.description ?? ""}
								onChange={(e) =>
									setForm((prev) => ({
										...prev,
										description: e.target.value,
									}))
								}
							/>
						</div>

						<div className="flex justify-end gap-3">
							<Button type="button" variant="destructive" onClick={handleDelete} disabled={isDeleting}>
								<Icon icon="solar:trash-bin-minimalistic-bold-duotone" size={16} className="mr-1" />
								{isDeleting ? "Deleting..." : "Delete"}
							</Button>
							<Button type="button" onClick={handleSave} disabled={isSaving}>
								<Icon icon="solar:pen-bold-duotone" size={16} className="mr-1" />
								{isSaving ? "Saving..." : "Update Expense"}
							</Button>
						</div>
					</CardContent>
				</Card>

				{/* Read-only summary */}
				<Card>
					<CardHeader>
						<CardTitle>Summary</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="p-4 bg-gray-50 rounded-lg space-y-1">
							<Text className="font-semibold">Amount</Text>
							<Text className="text-2xl font-bold text-red-600">{formatCurrency(expense.amount || 0)}</Text>
						</div>
						<div className="space-y-2">
							<div className="flex justify-between text-sm">
								<Text className="text-gray-600">Project</Text>
								<Text className="font-semibold">{expense.projectName || "-"}</Text>
							</div>
							<div className="flex justify-between text-sm">
								<Text className="text-gray-600">Date</Text>
								<Text className="font-semibold">
									{expense.expenseDate ? new Date(expense.expenseDate).toLocaleDateString() : "-"}
								</Text>
							</div>
							<div className="flex justify-between text-sm">
								<Text className="text-gray-600">Submitted By</Text>
								<Text className="font-semibold">{expense.submittedByName || "-"}</Text>
							</div>
							<div className="flex justify-between text-sm">
								<Text className="text-gray-600">Approved By</Text>
								<Text className="font-semibold">{expense.approvedByName || "-"}</Text>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
