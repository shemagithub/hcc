import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import PhoneInput from "@/components/phone-input";
import { departmentService, Department, CreateDepartmentRequest } from "@/api/services/departmentService";

interface EditDepartmentForm {
	name: string;
	description: string;
	departmentCode: string;
	budget: string;
	location: string;
	phone: string;
	email: string;
	website: string;
	status: "active" | "inactive";
	notes: string;
}

const locationOptions = [
	"Headquarters - Floor 1",
	"Headquarters - Floor 2",
	"Headquarters - Floor 3",
	"Branch Office - Downtown",
	"Branch Office - Suburbs",
	"Remote",
];

export default function EditDepartmentPage() {
	const navigate = useNavigate();
	const { id } = useParams<{ id: string }>();

	const [formData, setFormData] = useState<EditDepartmentForm>({
		name: "",
		description: "",
		departmentCode: "",
		budget: "",
		location: "",
		phone: "",
		email: "",
		website: "",
		status: "active",
		notes: "",
	});

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoading, setIsLoading] = useState(true);
	const [errors, setErrors] = useState<Partial<EditDepartmentForm>>({});

	// Load department data on component mount
	useEffect(() => {
		const loadDepartment = async () => {
			if (!id) {
				toast.error("Department ID is required");
				navigate("/teams/departments");
				return;
			}

			try {
				setIsLoading(true);
				const response = await departmentService.getDepartmentById(parseInt(id));

				if (response.success && response.data) {
					const department = response.data;
					setFormData({
						name: department.name || "",
						description: department.description || "",
						departmentCode: department.departmentCode || "",
						budget: department.budget ? department.budget.toString() : "",
						location: department.location || "",
						phone: department.phone || "",
						email: department.email || "",
						website: department.website || "",
						status: department.status || "active",
						notes: department.notes || "",
					});
				} else {
					toast.error(response.message || "Failed to load department data");
					navigate("/teams/departments");
				}
			} catch (error: any) {
				console.error("Error loading department:", error);
				toast.error(error.message || "Failed to load department data");
				navigate("/teams/departments");
			} finally {
				setIsLoading(false);
			}
		};

		loadDepartment();
	}, [id, navigate]);

	const handleInputChange = (field: keyof EditDepartmentForm, value: string) => {
		setFormData((prev) => ({
			...prev,
			[field]: value,
		}));

		// Clear error when user starts typing
		if (errors[field]) {
			setErrors((prev) => ({
				...prev,
				[field]: undefined,
			}));
		}
	};

	const validateForm = (): boolean => {
		const newErrors: Partial<EditDepartmentForm> = {};

		if (!formData.name.trim()) {
			newErrors.name = "Department name is required";
		}

		if (!formData.description.trim()) {
			newErrors.description = "Description is required";
		}

		if (!formData.departmentCode.trim()) {
			newErrors.departmentCode = "Department code is required";
		} else if (!/^[A-Z0-9-]+$/.test(formData.departmentCode)) {
			newErrors.departmentCode = "Department code must contain only uppercase letters, numbers, and hyphens";
		}

		if (!formData.location.trim()) {
			newErrors.location = "Location is required";
		}

		if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
			newErrors.email = "Please enter a valid email address";
		}

		if (formData.website && !/^https?:\/\/.+/.test(formData.website)) {
			newErrors.website = "Please enter a valid website URL (starting with http:// or https://)";
		}

		if (formData.budget && !/^\d+(\.\d{2})?$/.test(formData.budget)) {
			newErrors.budget = "Please enter a valid budget amount";
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!id) {
			toast.error("Department ID is required");
			return;
		}

		if (!validateForm()) {
			toast.error("Please fix the errors before submitting");
			return;
		}

		setIsSubmitting(true);
		setErrors({});

		try {
			// Prepare data for API
			const departmentData: Partial<CreateDepartmentRequest> = {
				name: formData.name,
				description: formData.description,
				departmentCode: formData.departmentCode,
				location: formData.location,
				budget: formData.budget ? parseFloat(formData.budget) : undefined,
				phone: formData.phone || undefined,
				email: formData.email || undefined,
				website: formData.website || undefined,
				status: formData.status,
				notes: formData.notes || undefined,
			};

			const response = await departmentService.updateDepartment(parseInt(id), departmentData);

			if (response.success) {
				toast.success("Department updated successfully!");
				// Navigate back to departments list
				navigate("/teams/departments");
			} else {
				toast.error(response.message || "Failed to update department");
			}
		} catch (error: any) {
			console.error("Error updating department:", error);

			// Handle specific error cases
			if (error.message.includes("Department code already exists")) {
				setErrors({ departmentCode: "Department code already exists" });
				toast.error("Department code already exists. Please choose a different code.");
			} else if (error.message.includes("Invalid email format")) {
				setErrors({ email: "Invalid email format" });
				toast.error("Please enter a valid email address.");
			} else if (error.message.includes("Website URL must start with")) {
				setErrors({ website: "Website URL must start with http:// or https://" });
				toast.error("Website URL must start with http:// or https://");
			} else if (error.message.includes("Budget must be a valid number")) {
				setErrors({ budget: "Budget must be a valid number" });
				toast.error("Please enter a valid budget amount.");
			} else {
				toast.error(error.message || "Error updating department. Please try again.");
			}
		} finally {
			setIsSubmitting(false);
		}
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<div className="flex items-center space-x-2">
					<Icon icon="solar:loading-bold-duotone" className="h-6 w-6 animate-spin" />
					<span>Loading department data...</span>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Edit Department</h1>
					<p className="text-muted-foreground">Update department information and settings</p>
				</div>
				<Button variant="outline" onClick={() => navigate("/teams/departments")}>
					<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
					Back
				</Button>
			</div>

			{/* Form */}
			<Card className="max-w-4xl">
				<CardHeader>
					<CardTitle>Department Information</CardTitle>
					<CardDescription>Update the department details. All fields marked with * are required.</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						{/* Basic Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Basic Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="name">
										Department Name <span className="text-destructive">*</span>
									</Label>
									<Input
										id="name"
										value={formData.name}
										onChange={(e) => handleInputChange("name", e.target.value)}
										placeholder="Enter department name"
										required
										className={errors.name ? "border-destructive" : ""}
									/>
									{errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
								</div>
								<div className="space-y-2">
									<Label htmlFor="departmentCode">
										Department Code <span className="text-destructive">*</span>
									</Label>
									<Input
										id="departmentCode"
										value={formData.departmentCode}
										onChange={(e) => handleInputChange("departmentCode", e.target.value.toUpperCase())}
										placeholder="e.g., ENG-001, HR-002"
										required
										className={errors.departmentCode ? "border-destructive" : ""}
									/>
									{errors.departmentCode && <p className="text-sm text-destructive">{errors.departmentCode}</p>}
									<p className="text-xs text-muted-foreground">Unique identifier for the department</p>
								</div>
							</div>
							<div className="space-y-2">
								<Label htmlFor="description">
									Description <span className="text-destructive">*</span>
								</Label>
								<Textarea
									id="description"
									value={formData.description}
									onChange={(e) => handleInputChange("description", e.target.value)}
									placeholder="Describe the department's purpose and responsibilities..."
									rows={3}
									required
									className={errors.description ? "border-destructive" : ""}
								/>
								{errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
							</div>
						</div>

						{/* Location & Resources */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Location & Resources</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="location">
										Location <span className="text-destructive">*</span>
									</Label>
									<Select value={formData.location} onValueChange={(value) => handleInputChange("location", value)}>
										<SelectTrigger className={errors.location ? "border-destructive" : ""}>
											<SelectValue placeholder="Select location" />
										</SelectTrigger>
										<SelectContent>
											{locationOptions.map((location) => (
												<SelectItem key={location} value={location}>
													{location}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
									{errors.location && <p className="text-sm text-destructive">{errors.location}</p>}
								</div>
								<div className="space-y-2">
									<Label htmlFor="budget">Annual Budget</Label>
									<Input
										id="budget"
										type="text"
										value={formData.budget}
										onChange={(e) => handleInputChange("budget", e.target.value)}
										placeholder="Enter budget amount (e.g., 500000)"
										className={errors.budget ? "border-destructive" : ""}
									/>
									{errors.budget && <p className="text-sm text-destructive">{errors.budget}</p>}
									<p className="text-xs text-muted-foreground">Optional: Enter annual budget for the department</p>
								</div>
							</div>
						</div>

						{/* Contact Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Contact Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="phone">Phone Number</Label>
									<PhoneInput
										id="phone"
										value={formData.phone}
										onChange={(phone) => handleInputChange("phone", phone)}
										placeholder="788 123 456"
									/>
									<p className="text-xs text-muted-foreground">Optional: Department contact number</p>
								</div>
								<div className="space-y-2">
									<Label htmlFor="email">Email Address</Label>
									<Input
										id="email"
										type="email"
										value={formData.email}
										onChange={(e) => handleInputChange("email", e.target.value)}
										placeholder="Enter email address"
										className={errors.email ? "border-destructive" : ""}
									/>
									{errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
									<p className="text-xs text-muted-foreground">Optional: Department email address</p>
								</div>
							</div>
							<div className="space-y-2">
								<Label htmlFor="website">Website URL</Label>
								<Input
									id="website"
									type="url"
									value={formData.website}
									onChange={(e) => handleInputChange("website", e.target.value)}
									placeholder="https://example.com"
									className={errors.website ? "border-destructive" : ""}
								/>
								{errors.website && <p className="text-sm text-destructive">{errors.website}</p>}
								<p className="text-xs text-muted-foreground">Optional: Department website or portal URL</p>
							</div>
						</div>

						{/* Status */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Status</h3>
							<div className="space-y-2">
								<Label htmlFor="status">
									Department Status <span className="text-destructive">*</span>
								</Label>
								<Select value={formData.status} onValueChange={(value) => handleInputChange("status", value)}>
									<SelectTrigger>
										<SelectValue placeholder="Select status" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="active">Active - Department is operational</SelectItem>
										<SelectItem value="inactive">Inactive - Department is temporarily disabled</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>

						{/* Additional Notes */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Additional Information</h3>
							<div className="space-y-2">
								<Label htmlFor="notes">Notes</Label>
								<Textarea
									id="notes"
									value={formData.notes}
									onChange={(e) => handleInputChange("notes", e.target.value)}
									placeholder="Add any additional notes or special instructions..."
									rows={4}
								/>
							</div>
						</div>

						{/* Form Actions */}
						<div className="flex justify-end space-x-4 pt-6 border-t">
							<Button
								type="button"
								variant="outline"
								onClick={() => navigate("/teams/departments")}
								disabled={isSubmitting}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={isSubmitting}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Updating...
									</>
								) : (
									<>
										<Icon icon="solar:pen-bold-duotone" className="mr-2 h-4 w-4" />
										Update Department
									</>
								)}
							</Button>
						</div>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
