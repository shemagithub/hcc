import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import PhoneInput from "@/components/phone-input";
import staffService from "@/api/services/staffService";
import departmentService from "@/api/services/departmentService";
import roleService from "@/api/services/roleService";
import type { Department } from "@/api/services/departmentService";
import type { Role } from "@/api/services/roleService";

interface CreateStaffForm {
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	password: string;
	confirmPassword: string;
	department: string;
	departmentId: number | null;
	position: string;
	role: string;
	controlPanel: string;
	status: "active" | "inactive" | "pending";
	notes: string;
	profileImage?: string;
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

// Role definitions with permissions
const ROLE_DEFINITIONS = {
	admin: {
		name: "Administrator",
		description: "Full system access with all permissions",
		permissions: [
			"user_management",
			"system_settings",
			"data_export",
			"audit_logs",
			"role_management",
			"project_management",
			"financial_access",
			"report_generation",
		],
		departments: ["Engineering", "Marketing", "Sales", "HR", "Finance", "Operations", "Customer Service", "IT"],
	},
	manager: {
		name: "Manager",
		description: "Department management and team oversight",
		permissions: ["team_management", "project_management", "report_generation", "client_communication"],
		departments: ["Engineering", "Marketing", "Sales", "HR", "Finance", "Operations", "Customer Service", "IT"],
	},
	project_manager: {
		name: "Project Manager",
		description: "Manage projects and team members",
		permissions: [
			"project_management",
			"team_management",
			"task_assignment",
			"report_generation",
			"client_communication",
		],
		departments: ["Engineering", "Operations", "IT"],
	},
	team_lead: {
		name: "Team Lead",
		description: "Lead team members and manage tasks",
		permissions: ["team_management", "task_assignment", "project_view", "report_view"],
		departments: ["Engineering", "Marketing", "Sales", "Operations", "IT"],
	},
	employee: {
		name: "Employee",
		description: "Standard employee access",
		permissions: ["project_view", "task_view", "profile_edit", "time_tracking"],
		departments: ["Engineering", "Marketing", "Sales", "HR", "Finance", "Operations", "Customer Service", "IT"],
	},
	viewer: {
		name: "Viewer",
		description: "Read-only access to most features",
		permissions: ["project_view", "report_view", "profile_view"],
		departments: ["Engineering", "Marketing", "Sales", "HR", "Finance", "Operations", "Customer Service", "IT"],
	},
} as const;

// Department definitions
const DEPARTMENT_DEFINITIONS = {
	Engineering: { name: "Engineering", description: "Software development and technical operations" },
	Marketing: { name: "Marketing", description: "Brand promotion and customer acquisition" },
	Sales: { name: "Sales", description: "Client relations and revenue generation" },
	HR: { name: "Human Resources", description: "Employee management and organizational development" },
	Finance: { name: "Finance", description: "Financial planning and accounting" },
	Operations: { name: "Operations", description: "Business operations and logistics" },
	"Customer Service": { name: "Customer Service", description: "Client support and satisfaction" },
	IT: { name: "Information Technology", description: "Technical infrastructure and support" },
} as const;

export default function CreateStaffPage() {
	const navigate = useNavigate();
	const [formData, setFormData] = useState<CreateStaffForm>({
		firstName: "",
		lastName: "",
		email: "",
		phone: "",
		password: "",
		confirmPassword: "",
		department: "",
		departmentId: null,
		position: "",
		role: "employee",
		controlPanel: "",
		status: "pending",
		notes: "",
		profileImage: undefined,
	});

	const [isSubmitting, setIsSubmitting] = useState(false);
	const [errors, setErrors] = useState<Partial<CreateStaffForm>>({});
	const [departments, setDepartments] = useState<Department[]>([]);
	const [roles, setRoles] = useState<Role[]>([]);
	const [isLoadingDepartments, setIsLoadingDepartments] = useState(true);
	const [isLoadingRoles, setIsLoadingRoles] = useState(true);

	// Load departments and roles on mount
	useEffect(() => {
		const loadData = async () => {
			try {
				// Load departments
				const deptResponse = await departmentService.getDepartments({ limit: 100 });
				setDepartments(deptResponse.data || []);
				setIsLoadingDepartments(false);

				// Load roles
				const rolesResponse = await roleService.getRoles({ limit: 100 });
				setRoles(rolesResponse.data || []);
				setIsLoadingRoles(false);
			} catch (error) {
				console.error("Error loading data:", error);
				toast.error("Failed to load departments or roles");
				setIsLoadingDepartments(false);
				setIsLoadingRoles(false);
			}
		};
		loadData();
	}, []);

	const handleInputChange = (field: keyof CreateStaffForm, value: string | number | null) => {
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
		} else {
			// Handle control panel - convert "__none__" to empty string for storage
			if (field === "controlPanel" && value === "__none__") {
				setFormData((prev) => ({
					...prev,
					[field]: "",
				}));
			} else {
				setFormData((prev) => ({
					...prev,
					[field]: value as any,
				}));
			}
		}
	};

	const validateForm = (): boolean => {
		const newErrors: Partial<CreateStaffForm> = {};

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

		if (!formData.password.trim()) {
			newErrors.password = "Password is required";
		} else if (formData.password.length < 8) {
			newErrors.password = "Password must be at least 8 characters long";
		} else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(formData.password)) {
			newErrors.password = "Password must contain at least one uppercase letter, one lowercase letter, and one number";
		}

		if (!formData.confirmPassword.trim()) {
			newErrors.confirmPassword = "Please confirm your password";
		} else if (formData.password !== formData.confirmPassword) {
			newErrors.confirmPassword = "Passwords do not match";
		}

		if (!formData.departmentId) {
			newErrors.department = "Department is required";
		}

		if (!formData.position.trim()) {
			newErrors.position = "Position is required";
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!validateForm()) {
			toast.error("Please fix the errors before submitting");
			return;
		}

		setIsSubmitting(true);
		setErrors({});

		try {
			const createData = {
				firstName: formData.firstName,
				lastName: formData.lastName,
				email: formData.email,
				phone: formData.phone || undefined,
				password: formData.password,
				departmentId: formData.departmentId || undefined,
				position: formData.position,
				role: formData.role,
				controlPanel: formData.controlPanel || undefined,
				status: formData.status,
				notes: formData.notes || undefined,
				profileImage: formData.profileImage || undefined,
			};

			const response = await staffService.createStaff(createData);

			if (response.success) {
				toast.success(response.message || "Staff user created successfully!");

				// Reset form after successful submission
				setFormData({
					firstName: "",
					lastName: "",
					email: "",
					phone: "",
					password: "",
					confirmPassword: "",
					department: "",
					departmentId: null,
					position: "",
					role: "employee",
					controlPanel: "",
					status: "pending",
					notes: "",
					profileImage: undefined,
				});

				// Navigate back to staff list
				navigate("/teams/staff-users");
			} else {
				toast.error(response.message || "Failed to create staff user");
			}
		} catch (error: any) {
			console.error("Error creating staff user:", error);
			toast.error(error.message || "Error creating staff user. Please try again.");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Create Staff User</h1>
					<p className="text-muted-foreground">Add a new team member to your organization</p>
				</div>
				<Button variant="outline" onClick={() => navigate("/teams/staff-users")}>
					<Icon icon="solar:arrow-left-bold-duotone" className="mr-2 h-4 w-4" />
					Back
				</Button>
			</div>

			{/* Form */}
			<Card className="max-w-4xl">
				<CardHeader>
					<CardTitle>Staff Information</CardTitle>
					<CardDescription>
						Fill in the details for the new staff member. All fields marked with * are required.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						{/* Personal Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Personal Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="firstName">
										First Name <span className="text-destructive">*</span>
									</Label>
									<Input
										id="firstName"
										value={formData.firstName}
										onChange={(e) => handleInputChange("firstName", e.target.value)}
										placeholder="Enter first name"
										required
										className={errors.firstName ? "border-destructive" : ""}
									/>
									{errors.firstName && <p className="text-sm text-destructive">{errors.firstName}</p>}
								</div>
								<div className="space-y-2">
									<Label htmlFor="lastName">
										Last Name <span className="text-destructive">*</span>
									</Label>
									<Input
										id="lastName"
										value={formData.lastName}
										onChange={(e) => handleInputChange("lastName", e.target.value)}
										placeholder="Enter last name"
										required
										className={errors.lastName ? "border-destructive" : ""}
									/>
									{errors.lastName && <p className="text-sm text-destructive">{errors.lastName}</p>}
								</div>
							</div>
						</div>

						{/* Contact Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Contact Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="email">
										Email Address <span className="text-destructive">*</span>
									</Label>
									<Input
										id="email"
										type="email"
										value={formData.email}
										onChange={(e) => handleInputChange("email", e.target.value)}
										placeholder="Enter email address"
										required
										className={errors.email ? "border-destructive" : ""}
									/>
									{errors.email && <p className="text-sm text-destructive">{errors.email}</p>}
								</div>
								<div className="space-y-2">
									<Label htmlFor="phone">Phone Number</Label>
									<PhoneInput
										id="phone"
										value={formData.phone}
										onChange={(phone) => handleInputChange("phone", phone)}
										placeholder="788 123 456"
									/>
								</div>
							</div>
						</div>

						{/* Security Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Security Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="password">
										Password <span className="text-destructive">*</span>
									</Label>
									<Input
										id="password"
										type="password"
										value={formData.password}
										onChange={(e) => handleInputChange("password", e.target.value)}
										placeholder="Enter password"
										required
										className={errors.password ? "border-destructive" : ""}
									/>
									{errors.password && <p className="text-sm text-destructive">{errors.password}</p>}
									<p className="text-xs text-muted-foreground">
										Must be at least 8 characters with uppercase, lowercase, and number
									</p>
								</div>
								<div className="space-y-2">
									<Label htmlFor="confirmPassword">
										Confirm Password <span className="text-destructive">*</span>
									</Label>
									<Input
										id="confirmPassword"
										type="password"
										value={formData.confirmPassword}
										onChange={(e) => handleInputChange("confirmPassword", e.target.value)}
										placeholder="Confirm password"
										required
										className={errors.confirmPassword ? "border-destructive" : ""}
									/>
									{errors.confirmPassword && <p className="text-sm text-destructive">{errors.confirmPassword}</p>}
								</div>
							</div>
						</div>

						{/* Work Information */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Work Information</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="department">
										Department <span className="text-destructive">*</span>
									</Label>
									<Select
										value={formData.departmentId?.toString() || ""}
										onValueChange={(value) => handleInputChange("departmentId", parseInt(value))}
									>
										<SelectTrigger className={errors.department ? "border-destructive" : ""}>
											<SelectValue
												placeholder={isLoadingDepartments ? "Loading departments..." : "Select department"}
											/>
										</SelectTrigger>
										<SelectContent>
											{isLoadingDepartments ? (
												<SelectItem value="__loading__" disabled>
													Loading departments...
												</SelectItem>
											) : departments.length === 0 ? (
												<SelectItem value="__no_departments__" disabled>
													No departments available
												</SelectItem>
											) : (
												departments.map((dept) => (
													<SelectItem key={dept.id} value={dept.id.toString()}>
														{dept.name} {dept.departmentCode ? `(${dept.departmentCode})` : ""}
													</SelectItem>
												))
											)}
										</SelectContent>
									</Select>
									{errors.department && <p className="text-sm text-destructive">{errors.department}</p>}
								</div>
								<div className="space-y-2">
									<Label htmlFor="position">
										Position <span className="text-destructive">*</span>
									</Label>
									<Input
										id="position"
										value={formData.position}
										onChange={(e) => handleInputChange("position", e.target.value)}
										placeholder="Enter job position"
										required
										className={errors.position ? "border-destructive" : ""}
									/>
									{errors.position && <p className="text-sm text-destructive">{errors.position}</p>}
								</div>
							</div>
						</div>

						{/* Access & Permissions */}
						<div className="space-y-4">
							<h3 className="text-lg font-medium">Access & Permissions</h3>
							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="role">
										Role <span className="text-destructive">*</span>
									</Label>
									<Select value={formData.role} onValueChange={(value) => handleInputChange("role", value)}>
										<SelectTrigger>
											<SelectValue placeholder={isLoadingRoles ? "Loading roles..." : "Select role"} />
										</SelectTrigger>
										<SelectContent>
											{isLoadingRoles ? (
												<SelectItem value="__loading__" disabled>
													Loading roles...
												</SelectItem>
											) : roles.length === 0 ? (
												Object.entries(ROLE_DEFINITIONS).map(([key, role]) => (
													<SelectItem key={key} value={key}>
														{role.name} - {role.description}
													</SelectItem>
												))
											) : (
												roles.map((role) => (
													<SelectItem key={role.id} value={role.name}>
														{role.name} {role.description ? `- ${role.description}` : ""}
													</SelectItem>
												))
											)}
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
									<Label htmlFor="status">
										Initial Status <span className="text-destructive">*</span>
									</Label>
									<Select value={formData.status} onValueChange={(value) => handleInputChange("status", value)}>
										<SelectTrigger>
											<SelectValue placeholder="Select status" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="active">Active - Can login immediately</SelectItem>
											<SelectItem value="pending">Pending - Awaiting approval</SelectItem>
											<SelectItem value="inactive">Inactive - Disabled account</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>

							{/* Role Information Display */}
							{formData.role && (
								<div className="mt-4 p-4 bg-muted/50 rounded-lg">
									<h4 className="font-medium text-sm mb-2">Role Information</h4>
									<p className="text-sm text-muted-foreground mb-2">{ROLE_DEFINITIONS[formData.role]?.description}</p>
									<div className="text-xs text-muted-foreground">
										<strong>Permissions:</strong> {ROLE_DEFINITIONS[formData.role]?.permissions.join(", ")}
									</div>
								</div>
							)}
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
								onClick={() => navigate("/teams/staff-users")}
								disabled={isSubmitting}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={isSubmitting}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Creating...
									</>
								) : (
									<>
										<Icon icon="solar:user-plus-bold-duotone" className="mr-2 h-4 w-4" />
										Create Staff User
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
