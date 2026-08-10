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
import clientBillingService, { type CreateClientBillingRequest } from "@/api/services/clientBillingService";
import clientService from "@/api/services/clientService";
import projectService from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

export default function CreateBillingPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingClients, setIsLoadingClients] = useState(false);
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [clients, setClients] = useState<any[]>([]);
	const [projects, setProjects] = useState<any[]>([]);

	const [formData, setFormData] = useState<CreateClientBillingRequest>({
		clientId: 0,
		projectId: null,
		billingDate: new Date().toISOString().split("T")[0],
		dueDate: "",
		amount: 0,
		currency: "USD",
		status: "draft",
		invoiceId: null,
		description: null,
		paymentDate: null,
		paymentMethod: null,
		referenceNumber: null,
		notes: null,
	});

	useEffect(() => {
		loadClients();
		loadProjects();
	}, []);

	useEffect(() => {
		// Auto-set due date to 30 days after billing date
		if (formData.billingDate && !formData.dueDate) {
			const billingDate = new Date(formData.billingDate);
			const dueDate = new Date(billingDate);
			dueDate.setDate(dueDate.getDate() + 30);
			setFormData((prev) => ({ ...prev, dueDate: dueDate.toISOString().split("T")[0] }));
		}
	}, [formData.billingDate]);

	const loadClients = async () => {
		try {
			setIsLoadingClients(true);
			const response = await clientService.getClients({ limit: 1000 });
			if (response?.success && Array.isArray(response?.data)) {
				setClients(response.data);
			} else if (Array.isArray(response)) {
				setClients(response);
			} else {
				setClients([]);
			}
		} catch (error) {
			console.error("Error loading clients:", error);
			toast.error("Failed to load clients");
			setClients([]);
		} finally {
			setIsLoadingClients(false);
		}
	};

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
		if (!formData.clientId || !formData.billingDate || !formData.dueDate || !formData.amount) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (formData.amount <= 0) {
			toast.error("Amount must be greater than 0");
			return;
		}

		try {
			setIsSubmitting(true);
			await clientBillingService.createClientBilling(formData);
			toast.success("Client billing created successfully");
			navigate("/finance/stakeholders/clients");
		} catch (error: any) {
			console.error("Error creating client billing:", error);
			toast.error(error.message || "Failed to create client billing");
		} finally {
			setIsSubmitting(false);
		}
	};

	const selectedClient = clients.find((c) => (c.id || c.dbId) === formData.clientId);
	const selectedProject = projects.find((p) => p.id === formData.projectId);

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Create Client Billing</h1>
					<Text className="text-gray-600 mt-1">Create a new client billing record</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/stakeholders/clients")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
					Back to Client Billing
				</Button>
			</div>

			<form onSubmit={handleSubmit}>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Billing Form */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:document-add-bold-duotone" size={20} />
								Billing Details
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="clientId">Client *</Label>
								<Select
									value={formData.clientId ? formData.clientId.toString() : "all"}
									onValueChange={(value) =>
										setFormData({ ...formData, clientId: value === "all" ? 0 : parseInt(value) })
									}
									disabled={isLoadingClients}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select client" />
									</SelectTrigger>
									<SelectContent>
										{Array.isArray(clients) &&
											clients
												.filter((client) => client.id || client.dbId)
												.map((client) => {
													const clientId = String(client.id || client.dbId);
													return (
														<SelectItem key={clientId} value={clientId}>
															{client.name} - {client.company}
														</SelectItem>
													);
												})}
									</SelectContent>
								</Select>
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
									<Label htmlFor="billingDate">Billing Date *</Label>
									<Input
										id="billingDate"
										type="date"
										value={formData.billingDate}
										onChange={(e) => setFormData({ ...formData, billingDate: e.target.value })}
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
								<Label htmlFor="status">Status</Label>
								<Select
									value={formData.status}
									onValueChange={(value: any) => setFormData({ ...formData, status: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="draft">Draft</SelectItem>
										<SelectItem value="sent">Sent</SelectItem>
										<SelectItem value="paid">Paid</SelectItem>
										<SelectItem value="overdue">Overdue</SelectItem>
										<SelectItem value="cancelled">Cancelled</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="invoiceId">Invoice ID (Optional)</Label>
								<Input
									id="invoiceId"
									value={formData.invoiceId || ""}
									onChange={(e) => setFormData({ ...formData, invoiceId: e.target.value || null })}
									placeholder="e.g., INV-2024-001"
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
									placeholder="Billing description"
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
									Client
								</Text>
								<Text className="font-semibold">
									{selectedClient ? `${selectedClient.name} - ${selectedClient.company}` : "Not selected"}
								</Text>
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
									Billing Date
								</Text>
								<Text className="font-semibold">
									{formData.billingDate ? new Date(formData.billingDate).toLocaleDateString() : "Not specified"}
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
									Amount
								</Text>
								<Text className="font-semibold text-green-600 text-xl">
									{formData.amount > 0 ? formatCurrency(formData.amount) : "Not specified"}
								</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Status
								</Text>
								<Text className="font-semibold capitalize">{formData.status}</Text>
							</div>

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
											Create Billing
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
