import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import PhoneInput from "@/components/phone-input";
import { useStaffInfo } from "@/store/staffStore";
import staffService from "@/api/services/staffService";

interface ProfileFormData {
	firstName: string;
	lastName: string;
	email: string;
	phone: string;
	notes: string;
}

interface PasswordFormData {
	currentPassword: string;
	newPassword: string;
	confirmPassword: string;
}

export default function FinanceProfilePage() {
	const staff = useStaffInfo();
	const [loading, setLoading] = useState(false);
	const [passwordLoading, setPasswordLoading] = useState(false);
	const [showImageDialog, setShowImageDialog] = useState(false);
	const [profileImage, setProfileImage] = useState<string | null>(null);

	const profileForm = useForm<ProfileFormData>({
		defaultValues: {
			firstName: "",
			lastName: "",
			email: "",
			phone: "",
			notes: "",
		},
	});

	const passwordForm = useForm<PasswordFormData>({
		defaultValues: {
			currentPassword: "",
			newPassword: "",
			confirmPassword: "",
		},
	});

	// Load staff data on component mount
	useEffect(() => {
		if (staff.id) {
			profileForm.reset({
				firstName: staff.firstName || "",
				lastName: staff.lastName || "",
				email: staff.email || "",
				phone: staff.phone || "",
				notes: staff.notes || "",
			});
			setProfileImage(staff.profileImage);
		}
	}, [staff, profileForm]);

	const handleProfileUpdate = async (data: ProfileFormData) => {
		setLoading(true);
		try {
			await staffService.updateStaff(staff.id, data);
			toast.success("Profile updated successfully!");
		} catch (error: any) {
			toast.error(error.message || "Failed to update profile");
		} finally {
			setLoading(false);
		}
	};

	const handlePasswordChange = async (data: PasswordFormData) => {
		if (data.newPassword !== data.confirmPassword) {
			toast.error("New passwords do not match");
			return;
		}

		setPasswordLoading(true);
		try {
			await staffService.changePassword({
				currentPassword: data.currentPassword,
				newPassword: data.newPassword,
			});
			toast.success("Password changed successfully!");
			passwordForm.reset();
		} catch (error: any) {
			toast.error(error.message || "Failed to change password");
		} finally {
			setPasswordLoading(false);
		}
	};

	const handleImageClick = () => {
		setShowImageDialog(true);
	};

	const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (file) {
			const reader = new FileReader();
			reader.onload = (e) => {
				const result = e.target?.result as string;
				setProfileImage(result);
				// Here you would typically upload the image to the server
				toast.success("Profile image updated!");
			};
			reader.readAsDataURL(file);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Profile</h1>
					<Text className="text-gray-600 mt-1">Manage your account information and settings</Text>
				</div>
			</div>

			{/* Profile Image */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:user-bold-duotone" size={20} />
						Profile Picture
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex items-center gap-6">
						<Avatar className="w-20 h-20 cursor-pointer hover:opacity-80 transition-opacity" onClick={handleImageClick}>
							<AvatarImage src={profileImage || undefined} alt="Profile" />
							<AvatarFallback className="text-lg">
								{staff.firstName?.[0]}
								{staff.lastName?.[0]}
							</AvatarFallback>
						</Avatar>
						<div>
							<Text className="font-medium">Click to change profile picture</Text>
							<Text variant="body2" className="text-gray-500">
								JPG, PNG or GIF. Max size 2MB.
							</Text>
							<input
								type="file"
								accept="image/*"
								onChange={handleImageUpload}
								className="hidden"
								id="profile-image-upload"
							/>
							<Button
								variant="outline"
								size="sm"
								onClick={() => document.getElementById("profile-image-upload")?.click()}
								className="mt-2"
							>
								<Icon icon="solar:upload-bold-duotone" size={16} className="mr-1" />
								Upload Image
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Profile Information */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:user-bold-duotone" size={20} />
						Profile Information
					</CardTitle>
				</CardHeader>
				<CardContent>
					<form onSubmit={profileForm.handleSubmit(handleProfileUpdate)} className="space-y-6">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
							<div className="space-y-2">
								<Label htmlFor="firstName">First Name</Label>
								<Input id="firstName" {...profileForm.register("firstName", { required: "First name is required" })} />
							</div>
							<div className="space-y-2">
								<Label htmlFor="lastName">Last Name</Label>
								<Input id="lastName" {...profileForm.register("lastName", { required: "Last name is required" })} />
							</div>
						</div>

						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<Input
								id="email"
								type="email"
								{...profileForm.register("email", {
									required: "Email is required",
									pattern: {
										value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
										message: "Please enter a valid email address",
									},
								})}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="phone">Phone</Label>
							<PhoneInput
								id="phone"
								value={profileForm.watch("phone") || ""}
								onChange={(phone) => profileForm.setValue("phone", phone, { shouldDirty: true })}
								placeholder="788 123 456"
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="department">Department</Label>
							<Input id="department" value={staff.department || "Finance"} disabled />
						</div>

						<div className="space-y-2">
							<Label htmlFor="role">Role</Label>
							<Input id="role" value={staff.role || "Finance"} disabled />
						</div>

						<div className="space-y-2">
							<Label htmlFor="notes">Notes</Label>
							<Input id="notes" {...profileForm.register("notes")} placeholder="Additional notes or comments" />
						</div>

						<Button type="submit" disabled={loading}>
							{loading ? (
								<>
									<Icon icon="solar:loading-bold-duotone" size={18} className="mr-2 animate-spin" />
									Updating...
								</>
							) : (
								<>
									<Icon icon="solar:floppy-disk-bold-duotone" size={18} className="mr-2" />
									Update Profile
								</>
							)}
						</Button>
					</form>
				</CardContent>
			</Card>

			{/* Change Password */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:lock-password-bold-duotone" size={20} />
						Change Password
					</CardTitle>
				</CardHeader>
				<CardContent>
					<form onSubmit={passwordForm.handleSubmit(handlePasswordChange)} className="space-y-6">
						<div className="space-y-2">
							<Label htmlFor="currentPassword">Current Password</Label>
							<Input
								id="currentPassword"
								type="password"
								{...passwordForm.register("currentPassword", { required: "Current password is required" })}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="newPassword">New Password</Label>
							<Input
								id="newPassword"
								type="password"
								{...passwordForm.register("newPassword", {
									required: "New password is required",
									minLength: {
										value: 6,
										message: "Password must be at least 6 characters",
									},
								})}
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="confirmPassword">Confirm New Password</Label>
							<Input
								id="confirmPassword"
								type="password"
								{...passwordForm.register("confirmPassword", { required: "Please confirm your new password" })}
							/>
						</div>

						<Button type="submit" disabled={passwordLoading}>
							{passwordLoading ? (
								<>
									<Icon icon="solar:loading-bold-duotone" size={18} className="mr-2 animate-spin" />
									Updating...
								</>
							) : (
								<>
									<Icon icon="solar:lock-password-bold-duotone" size={18} className="mr-2" />
									Update Password
								</>
							)}
						</Button>
					</form>
				</CardContent>
			</Card>

			{/* Image Preview Dialog */}
			{showImageDialog && profileImage && (
				<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
					<div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
						<div className="flex justify-between items-center mb-4">
							<Text className="text-lg font-semibold">Profile Image</Text>
							<Button variant="outline" size="sm" onClick={() => setShowImageDialog(false)}>
								<Icon icon="solar:close-bold-duotone" size={16} />
							</Button>
						</div>
						<div className="flex justify-center">
							<Avatar className="w-32 h-32">
								<AvatarImage src={profileImage} alt="Profile" />
								<AvatarFallback className="text-2xl">
									{staff.firstName?.[0]}
									{staff.lastName?.[0]}
								</AvatarFallback>
							</Avatar>
						</div>
					</div>
				</div>
			)}
		</div>
	);
}
