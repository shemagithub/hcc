import { Icon } from "@/components/icon";
import staffService from "@/api/services/staffService";
import { useStaffActions, useStaffInfo } from "@/store/staffStore";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Badge } from "@/ui/badge";
import { Separator } from "@/ui/separator";
import { Text } from "@/ui/typography";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useImageViewController } from "@/components/image-viewer";
import PhoneInput from "@/components/phone-input";

// Simple client-side image compressor (canvas-based)
function compressImage(file: File, maxWidth: number = 800, quality: number = 0.7): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const img = new Image();
			img.onload = () => {
				const scale = Math.min(1, maxWidth / img.width);
				const width = Math.round(img.width * scale);
				const height = Math.round(img.height * scale);
				const canvas = document.createElement("canvas");
				canvas.width = width;
				canvas.height = height;
				const ctx = canvas.getContext("2d");
				if (!ctx) return reject(new Error("Canvas not supported"));
				ctx.drawImage(img, 0, 0, width, height);
				const dataUrl = canvas.toDataURL("image/jpeg", quality);
				resolve(dataUrl);
			};
			img.onerror = () => reject(new Error("Invalid image"));
			img.src = reader.result as string;
		};
		reader.onerror = () => reject(new Error("Failed to read file"));
		reader.readAsDataURL(file);
	});
}

export default function ProfileTab() {
	const staff = useStaffInfo();
	const { setStaffInfo } = useStaffActions();
	const { openViewer } = useImageViewController();

	const [isImageOpen, setIsImageOpen] = useState(false);
	const [saving, setSaving] = useState(false);
	const [showPasswordDialog, setShowPasswordDialog] = useState(false);
	const [passwordData, setPasswordData] = useState({
		newPassword: "",
		confirmPassword: "",
	});
	const [changingPassword, setChangingPassword] = useState(false);

	const controlPanel = ((staff as any).controlPanel || (staff as any).control_panel || "").toLowerCase().trim();
	const userRole = ((staff as any).role || "").toLowerCase().trim();

	// Check if user is in restricted control panel (team-skills, employee, driver) and not admin
	const isRestricted =
		(controlPanel === "team-skills" || controlPanel === "employee" || controlPanel === "driver") &&
		userRole !== "admin" &&
		userRole !== "superadmin";

	const [formData, setFormData] = useState({
		firstName: staff.firstName || "",
		lastName: staff.lastName || "",
		email: staff.email || "",
		phone: staff.phone || "",
		position: staff.position || "",
		notes: (staff as any).notes || "",
	});

	// Sync formData when staff info changes
	useEffect(() => {
		setFormData({
			firstName: staff.firstName || "",
			lastName: staff.lastName || "",
			email: staff.email || "",
			phone: staff.phone || "",
			position: staff.position || "",
			notes: (staff as any).notes || "",
		});
	}, [staff.firstName, staff.lastName, staff.email, staff.phone, staff.position, (staff as any).notes]);

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value } = e.target;
		setFormData((prev) => ({ ...prev, [name]: value }));
	};

	const handleSave = async () => {
		if (!staff.id) return;
		try {
			setSaving(true);

			// For restricted users, only allow editing specific fields
			const updateData: any = {};
			if (isRestricted) {
				// Only allow editing: firstName, lastName, email, phone
				updateData.firstName = formData.firstName;
				updateData.lastName = formData.lastName;
				updateData.email = formData.email;
				updateData.phone = formData.phone;
			} else {
				// Admin/superadmin can edit all fields
				updateData.firstName = formData.firstName;
				updateData.lastName = formData.lastName;
				updateData.email = formData.email;
				updateData.phone = formData.phone;
				updateData.position = formData.position;
				updateData.notes = formData.notes;
			}

			const updated = await staffService.updateStaff(staff.id, updateData);
			const data = (updated as any)?.data || updated;
			setStaffInfo({ ...staff, ...data } as any);
			toast.success("Profile updated");
		} catch (err: any) {
			toast.error(err.message || "Failed to update profile");
		} finally {
			setSaving(false);
		}
	};

	const handlePasswordChange = async () => {
		if (!staff.id) return;

		if (!passwordData.newPassword || !passwordData.confirmPassword) {
			toast.error("Please fill in all password fields");
			return;
		}

		if (passwordData.newPassword.length < 8) {
			toast.error("Password must be at least 8 characters long");
			return;
		}

		if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(passwordData.newPassword)) {
			toast.error("Password must contain at least one uppercase letter, one lowercase letter, and one number");
			return;
		}

		if (passwordData.newPassword !== passwordData.confirmPassword) {
			toast.error("Passwords do not match");
			return;
		}

		try {
			setChangingPassword(true);
			await staffService.resetPassword(staff.id, passwordData.newPassword);
			toast.success("Password changed successfully");
			setShowPasswordDialog(false);
			setPasswordData({ newPassword: "", confirmPassword: "" });
		} catch (err: any) {
			toast.error(err.message || "Failed to change password");
		} finally {
			setChangingPassword(false);
		}
	};

	// Get department name if available
	const departmentName = (staff as any).departmentName || (staff as any).department?.name || "—";
	const status = (staff as any).status || (staff as any).isActive !== false ? "Active" : "Inactive";
	const createdAt = (staff as any).createdAt || (staff as any).created_at || null;
	const lastLogin = (staff as any).lastLogin || (staff as any).last_login || null;

	const formatDate = (date: string | Date | null) => {
		if (!date) return "—";
		try {
			return new Date(date).toLocaleDateString("en-US", {
				year: "numeric",
				month: "long",
				day: "numeric",
			});
		} catch {
			return "—";
		}
	};

	const aboutItems = [
		{
			icon: <Icon icon="fa-solid:user" size={18} />,
			label: "Full Name",
			val: `${formData.firstName} ${formData.lastName}`.trim() || staff.email || "—",
		},
		{ icon: <Icon icon="eos-icons:role-binding" size={18} />, label: "Role", val: (staff as any).role || "—" },
		{ icon: <Icon icon="solar:buildings-bold-duotone" size={18} />, label: "Department", val: departmentName },
		{
			icon: <Icon icon="solar:monitor-smartphone-bold-duotone" size={18} />,
			label: "Control Panel",
			val: controlPanel || "—",
		},
		{ icon: <Icon icon="ph:phone-fill" size={18} />, label: "Contact", val: formData.phone || "—" },
		{ icon: <Icon icon="ic:baseline-email" size={18} />, label: "Email", val: formData.email || "—" },
		{ icon: <Icon icon="solar:user-check-rounded-bold-duotone" size={18} />, label: "Status", val: status },
		{ icon: <Icon icon="solar:calendar-bold-duotone" size={18} />, label: "Member Since", val: formatDate(createdAt) },
		{
			icon: <Icon icon="solar:clock-circle-bold-duotone" size={18} />,
			label: "Last Login",
			val: formatDate(lastLogin) || "Never",
		},
	];

	return (
		<div className="flex flex-col gap-4">
			<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
				<Card className="col-span-1">
					<CardHeader>
						<CardTitle>About</CardTitle>
						<CardDescription>Basic profile information</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="flex flex-col gap-4">
							{aboutItems.map((item) => (
								<div className="flex items-start gap-2" key={item.label}>
									<div className="mt-0.5 text-muted-foreground">{item.icon}</div>
									<div className="flex-1">
										<div className="text-sm font-medium text-muted-foreground mb-0.5">{item.label}</div>
										<div className="text-sm">{item.val}</div>
									</div>
								</div>
							))}
						</div>
					</CardContent>
				</Card>

				<Card className="col-span-1 md:col-span-2">
					<CardHeader>
						<CardTitle>Edit Profile</CardTitle>
						<CardDescription>
							{isRestricted
								? "You can only edit your name, email, phone number, and password"
								: "Update your profile information"}
						</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
							<Input name="firstName" value={formData.firstName} onChange={handleChange} placeholder="First name" />
							<Input name="lastName" value={formData.lastName} onChange={handleChange} placeholder="Last name" />
							<Input name="email" value={formData.email} onChange={handleChange} placeholder="Email" />
							<PhoneInput
								value={formData.phone}
								onChange={(phone) =>
									setFormData((prev) => ({
										...prev,
										phone,
									}))
								}
								placeholder="788 123 456"
							/>
							<Input
								name="position"
								value={formData.position}
								onChange={handleChange}
								placeholder="Position"
								disabled={isRestricted}
								className={isRestricted ? "opacity-60 cursor-not-allowed" : ""}
							/>
							<Input
								name="notes"
								value={formData.notes}
								onChange={handleChange}
								placeholder="Notes"
								disabled={isRestricted}
								className={isRestricted ? "opacity-60 cursor-not-allowed" : ""}
							/>
						</div>
						<div className="flex justify-between items-center mt-4">
							<Button variant="outline" onClick={() => setShowPasswordDialog(true)}>
								Change Password
							</Button>
							<Button onClick={handleSave} disabled={saving}>
								{saving ? "Saving..." : "Save Changes"}
							</Button>
						</div>
					</CardContent>
				</Card>
			</div>

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Profile Picture</CardTitle>
						<CardDescription>Update your profile picture</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="flex items-center gap-4">
							<div className="relative">
								<img
									src={staff.profileImage || (staff as any).avatar || "/placeholder-avatar.png"}
									alt="profile"
									className="h-20 w-20 rounded-full cursor-pointer hover:opacity-90 transition-opacity border-2 border-border"
									onClick={() => {
										if (staff.profileImage || (staff as any).avatar) {
											openViewer(staff.profileImage || (staff as any).avatar, "Profile Image");
										}
									}}
									onError={(e) => {
										(e.target as HTMLImageElement).src = "/placeholder-avatar.png";
									}}
								/>
								{status === "Active" && (
									<div className="absolute bottom-0 right-0 h-4 w-4 bg-green-500 rounded-full border-2 border-background"></div>
								)}
							</div>
							<div className="flex-1">
								<Text variant="body2" className="text-muted-foreground mb-2">
									Click on the image to view full size
								</Text>
								<label>
									<input
										type="file"
										accept="image/*"
										className="hidden"
										onChange={async (e) => {
											const file = e.target.files?.[0];
											if (!file || !staff.id) return;
											try {
												// Basic guard for huge files
												if (file.size > 5 * 1024 * 1024) {
													toast.error("Image is too large. Please choose a smaller file (<5MB)");
													return;
												}
												const base64 = await compressImage(file, 800, 0.7);
												const resp = await staffService.updateStaff(staff.id!, { profileImage: base64 });
												const data = (resp as any)?.data || resp;
												setStaffInfo({ ...staff, profileImage: data.profileImage } as any);
												toast.success("Profile image updated");
											} catch (err: any) {
												toast.error(err.message || "Failed to update image");
											}
										}}
									/>
									<Button asChild variant="outline" size="sm">
										<span>Change Picture</span>
									</Button>
								</label>
							</div>
						</div>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Account Information</CardTitle>
						<CardDescription>Your account details</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="flex flex-col gap-3">
							<div className="flex items-center justify-between">
								<Text variant="body2" className="text-muted-foreground">
									User ID
								</Text>
								<Text variant="body2" className="font-mono text-sm">
									{staff.id || staff.dbId || "—"}
								</Text>
							</div>
							<Separator />
							<div className="flex items-center justify-between">
								<Text variant="body2" className="text-muted-foreground">
									Status
								</Text>
								<Badge variant={status === "Active" ? "default" : "secondary"}>{status}</Badge>
							</div>
							<Separator />
							<div className="flex items-center justify-between">
								<Text variant="body2" className="text-muted-foreground">
									Control Panel
								</Text>
								<Badge variant="outline">{controlPanel || "—"}</Badge>
							</div>
							<Separator />
							<div className="flex items-center justify-between">
								<Text variant="body2" className="text-muted-foreground">
									Department
								</Text>
								<Text variant="body2">{departmentName}</Text>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>

			<Dialog open={isImageOpen} onOpenChange={setIsImageOpen}>
				<DialogContent className="max-w-3xl">
					<DialogHeader>
						<DialogTitle>Profile Image</DialogTitle>
					</DialogHeader>
					<img src={staff.profileImage || (staff as any).avatar} alt="profile" className="w-full h-auto rounded" />
				</DialogContent>
			</Dialog>

			<Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Change Password</DialogTitle>
					</DialogHeader>
					<div className="flex flex-col gap-4">
						<div className="flex flex-col gap-2">
							<Text variant="body2" className="text-muted-foreground">
								New Password
							</Text>
							<Input
								type="password"
								value={passwordData.newPassword}
								onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
								placeholder="Enter new password"
							/>
							<Text variant="caption" className="text-muted-foreground">
								Must be at least 8 characters with uppercase, lowercase, and number
							</Text>
						</div>
						<div className="flex flex-col gap-2">
							<Text variant="body2" className="text-muted-foreground">
								Confirm Password
							</Text>
							<Input
								type="password"
								value={passwordData.confirmPassword}
								onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
								placeholder="Confirm new password"
							/>
						</div>
						<div className="flex justify-end gap-2 mt-2">
							<Button
								variant="outline"
								onClick={() => {
									setShowPasswordDialog(false);
									setPasswordData({ newPassword: "", confirmPassword: "" });
								}}
							>
								Cancel
							</Button>
							<Button onClick={handlePasswordChange} disabled={changingPassword}>
								{changingPassword ? "Changing..." : "Change Password"}
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
