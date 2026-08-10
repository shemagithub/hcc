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
import vendorPaymentService, { type CreateVendorPaymentRequest } from "@/api/services/vendorPaymentService";
import projectService from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

export default function CreatePaymentPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [projects, setProjects] = useState<any[]>([]);

	const [formData, setFormData] = useState<CreateVendorPaymentRequest>({
		vendorName: "",
		vendorId: null,
		projectId: null,
		invoiceNumber: null,
		invoiceDate: null,
		amount: 0,
		currency: "USD",
		dueDate: "",
		paymentDate: null,
		status: "pending_approval",
		paymentMethod: null,
		referenceNumber: null,
		description: null,
		category: null,
		approvedBy: null,
		approvedByName: null,
		approvalDate: null,
		notes: null,
	});

	useEffect(() => {
		loadProjects();
	}, []);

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
		if (!formData.vendorName || !formData.dueDate || !formData.amount) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (formData.amount <= 0) {
			toast.error("Amount must be greater than 0");
			return;
		}

		try {
			setIsSubmitting(true);
			await vendorPaymentService.createVendorPayment(formData);
			toast.success("Vendor payment created successfully");
			navigate("/finance/stakeholders/vendors");
		} catch (error: any) {
			console.error("Error creating vendor payment:", error);
			toast.error(error.message || "Failed to create vendor payment");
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
					<h1 className="text-3xl font-bold text-gray-900">Create Vendor Payment</h1>
					<Text className="text-gray-600 mt-1">Create a new vendor payment record</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/stakeholders/vendors")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
					Back to Vendor Payments
				</Button>
			</div>

			<form onSubmit={handleSubmit}>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Payment Form */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:wallet-money-bold-duotone" size={20} />
								Payment Details
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="vendorName">Vendor Name *</Label>
								<Input
									id="vendorName"
									value={formData.vendorName}
									onChange={(e) => setFormData({ ...formData, vendorName: e.target.value })}
									placeholder="Enter vendor name"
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

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="invoiceNumber">Invoice Number (Optional)</Label>
									<Input
										id="invoiceNumber"
										value={formData.invoiceNumber || ""}
										onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value || null })}
										placeholder="e.g., INV-2024-001"
									/>
								</div>
								<div>
									<Label htmlFor="invoiceDate">Invoice Date (Optional)</Label>
									<Input
										id="invoiceDate"
										type="date"
										value={formData.invoiceDate || ""}
										onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value || null })}
									/>
								</div>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="amount">Amount *</Label>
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
										<SelectItem value="pending_approval">Pending Approval</SelectItem>
										<SelectItem value="approved">Approved</SelectItem>
										<SelectItem value="paid">Paid</SelectItem>
										<SelectItem value="cancelled">Cancelled</SelectItem>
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
									<div>
										<Label htmlFor="referenceNumber">Reference Number</Label>
										<Input
											id="referenceNumber"
											value={formData.referenceNumber || ""}
											onChange={(e) => setFormData({ ...formData, referenceNumber: e.target.value || null })}
											placeholder="Payment reference number"
										/>
									</div>
								</>
							)}

							<div>
								<Label htmlFor="description">Description (Optional)</Label>
								<Textarea
									id="description"
									value={formData.description || ""}
									onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
									placeholder="Payment description"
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
									Vendor Name
								</Text>
								<Text className="font-semibold">{formData.vendorName || "Not specified"}</Text>
							</div>

							{selectedProject && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Project
									</Text>
									<Text className="font-semibold">{selectedProject.name}</Text>
								</div>
							)}

							{formData.invoiceNumber && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Invoice Number
									</Text>
									<Text className="font-semibold">{formData.invoiceNumber}</Text>
								</div>
							)}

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
									Amount
								</Text>
								<Text className="font-semibold text-red-600 text-xl">
									{formData.amount > 0 ? formatCurrency(formData.amount) : "Not specified"}
								</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Status
								</Text>
								<Text className="font-semibold capitalize">{formData.status?.replace("_", " ")}</Text>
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
											Creating...
										</>
									) : (
										<>
											<Icon icon="solar:check-circle-bold-duotone" size={18} className="mr-2" />
											Create Payment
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
