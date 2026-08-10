import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Text } from "@/ui/typography";
import { Checkbox } from "@/ui/checkbox";
import { toast } from "sonner";
import PhoneInput from "@/components/phone-input";
import clientService, { type Client, type UpdateClientRequest } from "@/api/services/clientService";

export default function EditClientPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [client, setClient] = useState<Client | null>(null);
	const [formData, setFormData] = useState<UpdateClientRequest>({
		name: "",
		company: "",
		email: "",
		phone: "",
		address: "",
		status: "pending",
		accessLevel: "no_access",
		canViewReports: false,
		canViewTimelines: false,
		canViewInvoices: false,
		canDownloadFiles: false,
		notes: "",
	});

	useEffect(() => {
		if (id) {
			loadClient();
		}
	}, [id]);

	const loadClient = async () => {
		if (!id) {
			toast.error("Invalid client ID");
			navigate("/teams/clients");
			return;
		}

		try {
			setIsLoading(true);
			console.log("Loading client for edit with ID:", id);
			const response = await clientService.getClientById(id);
			// API response structure: { success: true, data: Client }
			// apiClient.get() returns response.data, so response is the backend response: { success, data, message }
			if (response && response.success !== false && response.data) {
				const clientData = response.data;
				setClient(clientData);
				setFormData({
					name: clientData.name,
					company: clientData.company,
					email: clientData.email,
					phone: clientData.phone || "",
					address: clientData.address || "",
					status: clientData.status,
					accessLevel: clientData.accessLevel,
					canViewReports: clientData.portalSettings?.canViewReports || false,
					canViewTimelines: clientData.portalSettings?.canViewTimelines || false,
					canViewInvoices: clientData.portalSettings?.canViewInvoices || false,
					canDownloadFiles: clientData.portalSettings?.canDownloadFiles || false,
					notes: clientData.notes || "",
				});
			} else {
				console.error("Invalid client data structure:", response);
				toast.error("Client not found or invalid data format");
				navigate("/teams/clients");
			}
		} catch (error: any) {
			console.error("Error loading client:", error);
			toast.error(error.message || "Failed to load client");
			navigate("/teams/clients");
		} finally {
			setIsLoading(false);
		}
	};

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
		const { id, value } = e.target;
		setFormData((prev) => ({ ...prev, [id]: value }));
	};

	const handleSelectChange = (id: string, value: string) => {
		setFormData((prev) => ({ ...prev, [id]: value }));
	};

	const handleCheckboxChange = (id: keyof UpdateClientRequest, checked: boolean) => {
		setFormData((prev) => ({ ...prev, [id]: checked }));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		if (isSubmitting || !id) return;

		// Validation
		if (!formData.name || !formData.company || !formData.email) {
			toast.error("Please fill in all required fields: Name, Company, and Email.");
			return;
		}

		// Validate email format
		const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
		if (!emailRegex.test(formData.email)) {
			toast.error("Please enter a valid email address.");
			return;
		}

		try {
			setIsSubmitting(true);
			await clientService.updateClient(id, formData);
			toast.success("Client updated successfully!");
			navigate("/teams/clients");
		} catch (error: any) {
			console.error("Error updating client:", error);
			toast.error(error.message || "Failed to update client. Please try again.");
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<div className="text-center">
					<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-2" />
					<p className="text-muted-foreground">Loading client data...</p>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Edit Client</h1>
					<Text className="text-gray-600 mt-1">Update client information and settings</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/teams/clients")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
					Back to Clients
				</Button>
			</div>

			<form onSubmit={handleSubmit} className="space-y-6">
				{/* Basic Information */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:user-id-bold-duotone" size={20} />
							Basic Information
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<Label htmlFor="name">
									Full Name <span className="text-destructive">*</span>
								</Label>
								<Input
									id="name"
									value={formData.name}
									onChange={handleInputChange}
									placeholder="Enter client's full name"
									required
								/>
							</div>
							<div>
								<Label htmlFor="company">
									Company Name <span className="text-destructive">*</span>
								</Label>
								<Input
									id="company"
									value={formData.company}
									onChange={handleInputChange}
									placeholder="Enter company name"
									required
								/>
							</div>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<Label htmlFor="email">
									Email Address <span className="text-destructive">*</span>
								</Label>
								<Input
									id="email"
									type="email"
									value={formData.email}
									onChange={handleInputChange}
									placeholder="client@example.com"
									required
								/>
							</div>
							<div>
								<Label htmlFor="phone">Phone Number</Label>
								<PhoneInput
									id="phone"
									value={formData.phone || ""}
									onChange={(phone) => setFormData((prev) => ({ ...prev, phone }))}
									placeholder="788 123 456"
								/>
							</div>
						</div>

						<div>
							<Label htmlFor="address">Address</Label>
							<Textarea
								id="address"
								value={formData.address || ""}
								onChange={handleInputChange}
								placeholder="Enter client's address"
								rows={3}
							/>
						</div>
					</CardContent>
				</Card>

				{/* Status and Access Level */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:shield-check-bold-duotone" size={20} />
							Status & Access
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div>
								<Label htmlFor="status">Status</Label>
								<Select value={formData.status} onValueChange={(value) => handleSelectChange("status", value)}>
									<SelectTrigger id="status">
										<SelectValue placeholder="Select status" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="active">Active</SelectItem>
										<SelectItem value="pending">Pending</SelectItem>
										<SelectItem value="inactive">Inactive</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div>
								<Label htmlFor="accessLevel">Access Level</Label>
								<Select
									value={formData.accessLevel}
									onValueChange={(value) => handleSelectChange("accessLevel", value)}
								>
									<SelectTrigger id="accessLevel">
										<SelectValue placeholder="Select access level" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="no_access">No Access</SelectItem>
										<SelectItem value="limited_access">Limited Access</SelectItem>
										<SelectItem value="full_access">Full Access</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
					</CardContent>
				</Card>

				{/* Portal Settings */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:settings-bold-duotone" size={20} />
							Portal Settings
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<Text className="text-sm text-muted-foreground mb-4">
							Configure what the client can access in their portal
						</Text>
						<div className="space-y-3">
							<div className="flex items-center space-x-2">
								<Checkbox
									id="canViewReports"
									checked={formData.canViewReports || false}
									onCheckedChange={(checked) => handleCheckboxChange("canViewReports", checked === true)}
								/>
								<Label htmlFor="canViewReports" className="font-normal cursor-pointer">
									Can View Reports
								</Label>
							</div>
							<div className="flex items-center space-x-2">
								<Checkbox
									id="canViewTimelines"
									checked={formData.canViewTimelines || false}
									onCheckedChange={(checked) => handleCheckboxChange("canViewTimelines", checked === true)}
								/>
								<Label htmlFor="canViewTimelines" className="font-normal cursor-pointer">
									Can View Timelines
								</Label>
							</div>
							<div className="flex items-center space-x-2">
								<Checkbox
									id="canViewInvoices"
									checked={formData.canViewInvoices || false}
									onCheckedChange={(checked) => handleCheckboxChange("canViewInvoices", checked === true)}
								/>
								<Label htmlFor="canViewInvoices" className="font-normal cursor-pointer">
									Can View Invoices
								</Label>
							</div>
							<div className="flex items-center space-x-2">
								<Checkbox
									id="canDownloadFiles"
									checked={formData.canDownloadFiles || false}
									onCheckedChange={(checked) => handleCheckboxChange("canDownloadFiles", checked === true)}
								/>
								<Label htmlFor="canDownloadFiles" className="font-normal cursor-pointer">
									Can Download Files
								</Label>
							</div>
						</div>
					</CardContent>
				</Card>

				{/* Additional Notes */}
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:notes-bold-duotone" size={20} />
							Additional Notes
						</CardTitle>
					</CardHeader>
					<CardContent>
						<Textarea
							id="notes"
							value={formData.notes || ""}
							onChange={handleInputChange}
							placeholder="Enter any additional notes or information about this client..."
							rows={4}
						/>
					</CardContent>
				</Card>

				{/* Submit Buttons */}
				<div className="flex justify-end gap-3">
					<Button variant="outline" type="button" onClick={() => navigate("/teams/clients")}>
						Cancel
					</Button>
					<Button type="submit" disabled={isSubmitting}>
						{isSubmitting ? (
							<>
								<Icon icon="solar:loading-circle-bold-duotone" size={18} className="mr-2 animate-spin" />
								Updating...
							</>
						) : (
							<>
								<Icon icon="solar:check-circle-bold-duotone" size={18} className="mr-2" />
								Update Client
							</>
						)}
					</Button>
				</div>
			</form>
		</div>
	);
}
