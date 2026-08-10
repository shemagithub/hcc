import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import supplierInvoiceService, { type CreateSupplierInvoiceRequest } from "@/api/services/supplierInvoiceService";
import projectService from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

export default function RecordInvoicePage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [projects, setProjects] = useState<any[]>([]);

	const [formData, setFormData] = useState<CreateSupplierInvoiceRequest>({
		supplierName: "",
		supplierId: null,
		projectId: null,
		invoiceNumber: "",
		invoiceDate: new Date().toISOString().split("T")[0],
		receivedDate: new Date().toISOString().split("T")[0],
		dueDate: "",
		amount: 0,
		currency: "USD",
		taxAmount: null,
		totalAmount: 0,
		status: "pending",
		paymentId: null,
		paymentDate: null,
		paymentMethod: null,
		description: null,
		items: null,
		category: null,
		approvedBy: null,
		approvedByName: null,
		approvalDate: null,
		notes: null,
	});

	useEffect(() => {
		loadProjects();
	}, []);

	useEffect(() => {
		// Calculate total amount
		const tax = formData.taxAmount || 0;
		const total = formData.amount + tax;
		setFormData((prev) => ({ ...prev, totalAmount: total }));
	}, [formData.amount, formData.taxAmount]);

	useEffect(() => {
		// Auto-set due date to 30 days after invoice date
		if (formData.invoiceDate && !formData.dueDate) {
			const invoiceDate = new Date(formData.invoiceDate);
			const dueDate = new Date(invoiceDate);
			dueDate.setDate(dueDate.getDate() + 30);
			setFormData((prev) => ({ ...prev, dueDate: dueDate.toISOString().split("T")[0] }));
		}
	}, [formData.invoiceDate]);

	const loadProjects = async () => {
		try {
			setIsLoadingProjects(true);
			const response = await projectService.getProjects({ limit: 1000 });
			if (response?.success && Array.isArray(response?.data)) {
				setProjects(response.data);
			} else if (Array.isArray(response)) {
				setProjects(response);
			} else {
				setProjects([]);
			}
		} catch (error) {
			console.error("Error loading projects:", error);
			setProjects([]);
		} finally {
			setIsLoadingProjects(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validation
		if (
			!formData.supplierName ||
			!formData.invoiceNumber ||
			!formData.invoiceDate ||
			!formData.receivedDate ||
			!formData.dueDate ||
			!formData.amount
		) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (formData.amount <= 0) {
			toast.error("Amount must be greater than 0");
			return;
		}

		try {
			setIsSubmitting(true);
			await supplierInvoiceService.createSupplierInvoice(formData);
			toast.success("Supplier invoice recorded successfully");
			navigate("/finance/stakeholders/suppliers");
		} catch (error: any) {
			console.error("Error recording supplier invoice:", error);
			toast.error(error.message || "Failed to record supplier invoice");
		} finally {
			setIsSubmitting(false);
		}
	};

	const selectedProject = projects.find((p) => p.id === formData.projectId);

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Record Supplier Invoice</h1>
					<Text className="text-gray-600 mt-1">Record a new supplier invoice</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/stakeholders/suppliers")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
					Back to Supplier Invoices
				</Button>
			</div>

			<form onSubmit={handleSubmit}>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Invoice Form */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:receipt-bold-duotone" size={20} />
								Invoice Details
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="supplierName">Supplier Name *</Label>
								<Input
									id="supplierName"
									value={formData.supplierName}
									onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })}
									placeholder="Enter supplier name"
									required
								/>
							</div>

							<div>
								<Label htmlFor="projectId">Project (Optional)</Label>
								<Select
									value={formData.projectId ? formData.projectId.toString() : "all"}
									onValueChange={(value) =>
										setFormData({ ...formData, projectId: value === "all" ? null : parseInt(value) })
									}
									disabled={isLoadingProjects}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select project" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="all">No Project</SelectItem>
										{Array.isArray(projects) &&
											projects
												.filter((project) => project.id != null && project.id !== "")
												.map((project) => (
													<SelectItem key={project.id} value={String(project.id)}>
														{project.name} {project.code ? `(${project.code})` : ""}
													</SelectItem>
												))}
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="invoiceNumber">Invoice Number *</Label>
								<Input
									id="invoiceNumber"
									value={formData.invoiceNumber}
									onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
									placeholder="e.g., INV-2024-001"
									required
								/>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								<div>
									<Label htmlFor="invoiceDate">Invoice Date *</Label>
									<Input
										id="invoiceDate"
										type="date"
										value={formData.invoiceDate}
										onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
										required
									/>
								</div>
								<div>
									<Label htmlFor="receivedDate">Received Date *</Label>
									<Input
										id="receivedDate"
										type="date"
										value={formData.receivedDate}
										onChange={(e) => setFormData({ ...formData, receivedDate: e.target.value })}
										required
									/>
								</div>
								<div>
									<Label htmlFor="dueDate">Due Date *</Label>
									<Input
										id="dueDate"
										type="date"
										value={formData.dueDate}
										onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
										required
									/>
								</div>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
								<div>
									<Label htmlFor="amount">Subtotal *</Label>
									<Input
										id="amount"
										type="number"
										step="0.01"
										min="0"
										value={formData.amount}
										onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
										placeholder="0.00"
										required
									/>
								</div>
								<div>
									<Label htmlFor="taxAmount">Tax Amount (Optional)</Label>
									<Input
										id="taxAmount"
										type="number"
										step="0.01"
										min="0"
										value={formData.taxAmount || ""}
										onChange={(e) =>
											setFormData({ ...formData, taxAmount: e.target.value ? parseFloat(e.target.value) : null })
										}
										placeholder="0.00"
									/>
								</div>
								<div>
									<Label htmlFor="totalAmount">Total Amount</Label>
									<Input
										id="totalAmount"
										type="number"
										step="0.01"
										value={formData.totalAmount}
										disabled
										className="bg-gray-50 font-semibold"
									/>
								</div>
							</div>

							<div>
								<Label htmlFor="currency">Currency</Label>
								<Select
									value={formData.currency}
									onValueChange={(value) => setFormData({ ...formData, currency: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="USD">USD</SelectItem>
										<SelectItem value="EUR">EUR</SelectItem>
										<SelectItem value="GBP">GBP</SelectItem>
										<SelectItem value="RWF">RWF</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="status">Status</Label>
								<Select
									value={formData.status}
									onValueChange={(value: any) => setFormData({ ...formData, status: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="pending">Pending</SelectItem>
										<SelectItem value="approved">Approved</SelectItem>
										<SelectItem value="paid">Paid</SelectItem>
										<SelectItem value="rejected">Rejected</SelectItem>
										<SelectItem value="overdue">Overdue</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="category">Category (Optional)</Label>
								<Input
									id="category"
									value={formData.category || ""}
									onChange={(e) => setFormData({ ...formData, category: e.target.value || null })}
									placeholder="e.g., Services, Materials, Equipment"
								/>
							</div>

							{formData.status === "paid" && (
								<>
									<div>
										<Label htmlFor="paymentId">Payment ID (Optional)</Label>
										<Input
											id="paymentId"
											value={formData.paymentId || ""}
											onChange={(e) => setFormData({ ...formData, paymentId: e.target.value || null })}
											placeholder="Payment reference ID"
										/>
									</div>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div>
											<Label htmlFor="paymentDate">Payment Date</Label>
											<Input
												id="paymentDate"
												type="date"
												value={formData.paymentDate || ""}
												onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value || null })}
											/>
										</div>
										<div>
											<Label htmlFor="paymentMethod">Payment Method</Label>
											<Select
												value={formData.paymentMethod || "all"}
												onValueChange={(value) =>
													setFormData({ ...formData, paymentMethod: value === "all" ? null : (value as any) })
												}
											>
												<SelectTrigger>
													<SelectValue placeholder="Select payment method" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="all">Not specified</SelectItem>
													<SelectItem value="bank_transfer">Bank Transfer</SelectItem>
													<SelectItem value="check">Check</SelectItem>
													<SelectItem value="cash">Cash</SelectItem>
													<SelectItem value="credit_card">Credit Card</SelectItem>
													<SelectItem value="other">Other</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>
								</>
							)}

							<div>
								<Label htmlFor="description">Description (Optional)</Label>
								<Textarea
									id="description"
									value={formData.description || ""}
									onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
									placeholder="Invoice description"
									rows={3}
								/>
							</div>

							<div>
								<Label htmlFor="notes">Notes (Optional)</Label>
								<Textarea
									id="notes"
									value={formData.notes || ""}
									onChange={(e) => setFormData({ ...formData, notes: e.target.value || null })}
									placeholder="Internal notes"
									rows={2}
								/>
							</div>
						</CardContent>
					</Card>

					{/* Summary */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:document-text-bold-duotone" size={20} />
								Summary
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Supplier Name
								</Text>
								<Text className="font-semibold">{formData.supplierName || "Not specified"}</Text>
							</div>

							{selectedProject && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Project
									</Text>
									<Text className="font-semibold">{selectedProject.name}</Text>
								</div>
							)}

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Invoice Number
								</Text>
								<Text className="font-semibold">{formData.invoiceNumber || "Not specified"}</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Invoice Date
								</Text>
								<Text className="font-semibold">
									{formData.invoiceDate ? new Date(formData.invoiceDate).toLocaleDateString() : "Not specified"}
								</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Due Date
								</Text>
								<Text className="font-semibold">
									{formData.dueDate ? new Date(formData.dueDate).toLocaleDateString() : "Not specified"}
								</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Subtotal
								</Text>
								<Text className="font-semibold">{formatCurrency(formData.amount)}</Text>
							</div>

							{formData.taxAmount && formData.taxAmount > 0 && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Tax Amount
									</Text>
									<Text className="font-semibold">{formatCurrency(formData.taxAmount)}</Text>
								</div>
							)}

							<div className="p-4 bg-gray-50 rounded-lg space-y-2 border-t-2 border-gray-300">
								<Text variant="body2" className="text-gray-600">
									Total Amount
								</Text>
								<Text className="font-semibold text-red-600 text-xl">{formatCurrency(formData.totalAmount)}</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Status
								</Text>
								<Text className="font-semibold capitalize">{formData.status}</Text>
							</div>

							{formData.category && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Category
									</Text>
									<Text className="font-semibold">{formData.category}</Text>
								</div>
							)}

							<div className="pt-4 border-t">
								<Button type="submit" className="w-full" disabled={isSubmitting}>
									{isSubmitting ? (
										<>
											<Icon icon="solar:loading-circle-bold-duotone" size={18} className="mr-2 animate-spin" />
											Recording...
										</>
									) : (
										<>
											<Icon icon="solar:check-circle-bold-duotone" size={18} className="mr-2" />
											Record Invoice
										</>
									)}
								</Button>
							</div>
						</CardContent>
					</Card>
				</div>
			</form>
		</div>
	);
}
