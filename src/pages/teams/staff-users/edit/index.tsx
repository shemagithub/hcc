import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { toast } from "sonner";
import PhoneInput from "@/components/phone-input";
import staffService from "@/api/services/staffService";
import departmentService from "@/api/services/departmentService";
import roleService from "@/api/services/roleService";
import type { StaffUser, UpdateStaffRequest } from "@/api/services/staffService";
import type { Department } from "@/api/services/departmentService";
import type { Role } from "@/api/services/roleService";

interface EditStaffForm {
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	department: string;
	departmentId: number | null;
	position: string;
	role: string;
	controlPanel: string;
	status: "active" | "inactive" | "pending";
	notes: string;
	profileImage: string | null;
}

// Control Panel Options
const CONTROL_PANELS = [
	{ value: "dashboard", label: "SuperAdmin Dashboard" },
	{ value: "finance-department", label: "Finance Department Control Panel" },
	{ value: "finance", label: "Finance Control Panel" },
	{ value: "finance-project", label: "Finance Project Control Panel" },
	{ value: "logistic", label: "Logistic Control Panel" },
	{ value: "logistic-project", label: "Logistic Project Control Panel" },
	{ value: "department-director", label: "Department Director Control Panel" },
	{ value: "project-manager", label: "Project Manager Control Panel" },
	{ value: "contributor", label: "Contributor Control Panel" },
	{ value: "viewer", label: "Viewer Control Panel" },
	{ value: "project-team", label: "Project Team Portal" },
	{ value: "team-skills", label: "Team Skills Control Panel" },
	{ value: "employee", label: "Employee Control Panel" },
	{ value: "driver", label: "Driver Control Panel" },
] as const;

export default function EditStaffPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [isLoading, setIsLoading] = useState(true);
	const [isSaving, setIsSaving] = useState(false);
	const [departments, setDepartments] = useState<Department[]>([]);
	const [roles, setRoles] = useState<Role[]>([]);
	const [isLoadingDepartments, setIsLoadingDepartments] = useState(true);
	const [isLoadingRoles, setIsLoadingRoles] = useState(true);

	const [formData, setFormData] = useState<EditStaffForm>({
		firstName: "",
		lastName: "",
		email: "",
		phone: "",
		department: "",
		departmentId: null,
		position: "",
		role: "employee",
		controlPanel: "",
		status: "pending",
		notes: "",
		profileImage: null,
	});

	const [errors, setErrors] = useState<Partial<Record<keyof EditStaffForm, string>>>({});

	// Load staff data and departments
	useEffect(() => {
		const loadData = async () => {
			if (!id) {
				toast.error("Invalid staff ID");
				navigate("/teams/staff-users");
				return;
			}

			try {
				setIsLoading(true);

				// Load departments
				const deptResponse = await departmentService.getDepartments({ limit: 100 });
				setDepartments(deptResponse.data || []);
				setIsLoadingDepartments(false);

				// Load roles
				const rolesResponse = await roleService.getRoles({ limit: 100 });
				setRoles(rolesResponse.data || []);
				setIsLoadingRoles(false);

				// Load staff data
				const staffResponse = await staffService.getStaffById(parseInt(id));
				// Handle both response formats: { success: true, data: {...} } or direct data
				const staff = staffResponse?.data || staffResponse;

				if (staff && staff.id) {
					setFormData({
						firstName: staff.firstName || "",
						lastName: staff.lastName || "",
						email: staff.email || "",
						phone: staff.phone || "",
						department: staff.departmentName || staff.department || "",
						departmentId: staff.departmentId || null,
						position: staff.position || "",
						role: staff.role || "",
						controlPanel: staff.controlPanel || "",
						status: staff.status || "pending",
						notes: staff.notes || "",
						profileImage: staff.profileImage || staff.avatar || null,
					});
				} else {
					throw new Error("Staff member not found");
				}
			} catch (error) {
				console.error("Error loading staff data:", error);
				toast.error("Failed to load staff data");
				navigate("/teams/staff-users");
			} finally {
				setIsLoading(false);
			}
		};

		loadData();
	}, [id, navigate]);

	const handleInputChange = (field: keyof EditStaffForm, value: string | number | null) => {
		// Handle control panel - convert "__none__" to empty string for storage
		if (field === "controlPanel" && value === "__none__") {
			setFormData((prev) => ({
				...prev,
				[field]: "",
			}));
		} else {
			setFormData((prev) => ({
				...prev,
				[field]: value,
			}));
		}

		// Clear error when user starts typing
		if (errors[field]) {
			setErrors((prev) => ({
				...prev,
				[field]: undefined,
			}));
		}

		// Handle department selection
		if (field === "departmentId" && value) {
			const selectedDept = departments.find((dept) => dept.id === value);
			if (selectedDept) {
				setFormData((prev) => ({
					...prev,
					departmentId: value as number,
					department: selectedDept.name,
				}));
			}
		}
	};

	const handleDepartmentChange = (value: string) => {
		const deptId = parseInt(value);
		const selectedDept = departments.find((dept) => dept.id === deptId);
		if (selectedDept) {
			setFormData((prev) => ({
				...prev,
				departmentId: deptId,
				department: selectedDept.name,
			}));
			// Clear department error
			if (errors.departmentId) {
				setErrors((prev) => ({
					...prev,
					departmentId: undefined,
				}));
			}
		}
	};

	const compressImage = (file: File, maxWidth: number = 800, quality: number = 0.8): Promise<string> => {
		return new Promise((resolve) => {
			const canvas = document.createElement("canvas");
			const ctx = canvas.getContext("2d");
			const img = new Image();

			img.onload = () => {
				let { width, height } = img;
				if (width > maxWidth) {
					height = (height * maxWidth) / width;
					width = maxWidth;
				}

				canvas.width = width;
				canvas.height = height;

				ctx?.drawImage(img, 0, 0, width, height);
				const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
				resolve(compressedDataUrl);
			};

			img.src = URL.createObjectURL(file);
		});
	};

	const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (file) {
			if (!file.type.startsWith("image/")) {
				toast.error("Please select a valid image file");
				return;
			}

			if (file.size > 5 * 1024 * 1024) {
				toast.error("Image size must be less than 5MB");
				return;
			}

			try {
				const compressedImage = await compressImage(file, 800, 0.7);
				setFormData((prev) => ({
					...prev,
					profileImage: compressedImage,
				}));
				toast.success("Image uploaded and compressed successfully");
			} catch (error) {
				console.error("Error compressing image:", error);
				toast.error("Error processing image");
			}
		}
	};

	const removeImage = () => {
		setFormData((prev) => ({
			...prev,
			profileImage: null,
		}));
	};

	const validateForm = (): boolean => {
		const newErrors: Partial<Record<keyof EditStaffForm, string>> = {};

		if (!formData.firstName.trim()) {
			newErrors.firstName = "First name is required";
		}

		if (!formData.lastName.trim()) {
			newErrors.lastName = "Last name is required";
		}

		if (!formData.email.trim()) {
			newErrors.email = "Email is required";
		} else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
			newErrors.email = "Please enter a valid email address";
		}

		if (!formData.position.trim()) {
			newErrors.position = "Position is required";
		}

		if (!formData.departmentId) {
			newErrors.departmentId = "Department is required";
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!validateForm() || !id) {
			return;
		}

		try {
			setIsSaving(true);

			// Prepare update data - only include fields that have values
			const controlPanelValue = formData.controlPanel?.trim();
			const updateData: UpdateStaffRequest = {
				firstName: formData.firstName.trim(),
				lastName: formData.lastName.trim(),
				email: formData.email.trim(),
				phone: formData.phone?.trim() || undefined,
				department: formData.department?.trim() || undefined,
				departmentId: formData.departmentId || undefined,
				position: formData.position.trim(),
				role: formData.role.trim(),
				// Send controlPanel value or undefined (empty string will be converted to null by backend)
				controlPanel: controlPanelValue ? controlPanelValue : undefined,
				status: formData.status,
				notes: formData.notes?.trim() || undefined,
				profileImage: formData.profileImage || undefined,
			};

			console.log("Updating staff with data:", {
				...updateData,
				profileImage: updateData.profileImage ? "[BASE64_IMAGE]" : undefined,
			});

			const response = await staffService.updateStaff(parseInt(id), updateData);

			// Check if update was successful
			if (response?.success === false) {
				throw new Error(response.message || "Failed to update staff member");
			}

			toast.success("Staff member updated successfully");

			// Navigate back after a short delay to show success message
			setTimeout(() => {
				navigate("/teams/staff-users");
			}, 500);
		} catch (error: any) {
			console.error("Error updating staff:", error);
			const errorMessage = error?.response?.data?.message || error?.message || "Failed to update staff member";
			toast.error(errorMessage);
		} finally {
			setIsSaving(false);
		}
	};

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-[400px]">
				<div className="text-center">
					<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-2" />
					<p className="text-muted-foreground">Loading staff data...</p>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Edit Staff Member</h1>
					<p className="text-muted-foreground">Update staff member information</p>
				</div>
				<Button variant="outline" onClick={() => navigate("/teams/staff-users")}>
					<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
					Back to Staff
				</Button>
			</div>

			{/* Form */}
			<Card>
				<CardHeader>
					<CardTitle>Staff Information</CardTitle>
					<CardDescription>Update the staff member's details and settings</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						{/* Profile Image */}
						<div className="space-y-2">
							<Label>Profile Image</Label>
							<div className="flex items-center space-x-4">
								<Avatar className="w-20 h-20">
									<AvatarImage src={formData.profileImage || undefined} />
									<AvatarFallback className="text-lg">
										{formData.firstName[0]}
										{formData.lastName[0]}
									</AvatarFallback>
								</Avatar>
								<div className="space-y-2">
									<Input type="file" accept="image/*" onChange={handleImageUpload} className="max-w-sm" />
									{formData.profileImage && (
										<Button type="button" variant="outline" size="sm" onClick={removeImage}>
											<Icon icon="solar:trash-bin-trash-bold-duotone" className="mr-2 h-4 w-4" />
											Remove Image
										</Button>
									)}
								</div>
							</div>
						</div>

						{/* Basic Information */}
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="firstName">First Name *</Label>
								<Input
									id="firstName"
									value={formData.firstName}
									onChange={(e) => handleInputChange("firstName", e.target.value)}
									className={errors.firstName ? "border-destructive" : ""}
									placeholder="Enter first name"
								/>
								{errors.firstName && <p className="text-sm text-destructive">{errors.firstName}</p>}
							</div>

							<div className="space-y-2">
								<Label htmlFor="lastName">Last Name *</Label>
								<Input
									id="lastName"
									value={formData.lastName}
									onChange={(e) => handleInputChange("lastName", e.target.value)}
									className={errors.lastName ? "border-destructive" : ""}
									placeholder="Enter last name"
								/>
								{errors.lastName && <p className="text-sm text-destructive">{errors.lastName}</p>}
							</div>

							<div className="space-y-2">
								<Label htmlFor="email">Email *</Label>
								<Input
									id="email"
									type="email"
									value={formData.email}
									onChange={(e) => handleInputChange("email", e.target.value)}
									className={errors.email ? "border-destructive" : ""}
									placeholder="Enter email address"
								/>
								{errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
							</div>

							<div className="space-y-2">
								<Label htmlFor="phone">Phone</Label>
								<PhoneInput
									id="phone"
									value={formData.phone}
									onChange={(phone) => handleInputChange("phone", phone)}
									placeholder="788 123 456"
								/>
							</div>
						</div>

						{/* Work Information */}
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="department">Department *</Label>
								<Select
									value={formData.departmentId?.toString() || ""}
									onValueChange={handleDepartmentChange}
									disabled={isLoadingDepartments}
								>
									<SelectTrigger className={errors.departmentId ? "border-destructive" : ""}>
										<SelectValue placeholder={isLoadingDepartments ? "Loading departments..." : "Select department"} />
									</SelectTrigger>
									<SelectContent>
										{departments.length > 0 ? (
											departments.map((dept) => (
												<SelectItem key={dept.id} value={dept.id.toString()}>
													{dept.name} {dept.departmentCode ? `(${dept.departmentCode})` : ""}
												</SelectItem>
											))
										) : (
											<SelectItem value="no-departments" disabled>
												No departments available
											</SelectItem>
										)}
									</SelectContent>
								</Select>
								{errors.departmentId && <p className="text-sm text-destructive">{errors.departmentId}</p>}
							</div>

							<div className="space-y-2">
								<Label htmlFor="position">Position *</Label>
								<Input
									id="position"
									value={formData.position}
									onChange={(e) => handleInputChange("position", e.target.value)}
									className={errors.position ? "border-destructive" : ""}
									placeholder="Enter position"
								/>
								{errors.position && <p className="text-sm text-destructive">{errors.position}</p>}
							</div>

							<div className="space-y-2">
								<Label htmlFor="role">Role</Label>
								<Select
									value={formData.role}
									onValueChange={(value) => handleInputChange("role", value)}
									disabled={isLoadingRoles}
								>
									<SelectTrigger>
										<SelectValue placeholder={isLoadingRoles ? "Loading roles..." : "Select role"} />
									</SelectTrigger>
									<SelectContent>
										{roles.map((role) => (
											<SelectItem key={role.id} value={role.name}>
												{role.name} - {role.description}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							<div className="space-y-2">
								<Label htmlFor="controlPanel">Control Panel</Label>
								<Select
									value={formData.controlPanel || "__none__"}
									onValueChange={(value) => handleInputChange("controlPanel", value)}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select control panel (optional)" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="__none__">None</SelectItem>
										{CONTROL_PANELS.map((panel) => (
											<SelectItem key={panel.value} value={panel.value}>
												{panel.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>

							<div className="space-y-2">
								<Label htmlFor="status">Status</Label>
								<Select
									value={formData.status}
									onValueChange={(value) => handleInputChange("status", value as EditStaffForm["status"])}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="active">Active</SelectItem>
										<SelectItem value="inactive">Inactive</SelectItem>
										<SelectItem value="pending">Pending</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>

						{/* Notes */}
						<div className="space-y-2">
							<Label htmlFor="notes">Notes</Label>
							<Textarea
								id="notes"
								value={formData.notes}
								onChange={(e) => handleInputChange("notes", e.target.value)}
								placeholder="Enter any additional notes"
								rows={3}
							/>
						</div>

						{/* Submit Buttons */}
						<div className="flex justify-end space-x-2">
							<Button type="button" variant="outline" onClick={() => navigate("/teams/staff-users")}>
								Cancel
							</Button>
							<Button type="submit" disabled={isSaving}>
								{isSaving ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Updating...
									</>
								) : (
									<>
										<Icon icon="solar:check-bold-duotone" className="mr-2 h-4 w-4" />
										Update Staff Member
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
