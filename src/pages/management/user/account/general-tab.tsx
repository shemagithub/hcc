import { UploadAvatar } from "@/components/upload";
import PhoneInput from "@/components/phone-input";
import { useStaffInfo, useStaffActions } from "@/store/staffStore";
import staffService from "@/api/services/staffService";
import { Button } from "@/ui/button";
import { Card, CardContent, CardFooter } from "@/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel } from "@/ui/form";
import { Input } from "@/ui/input";
import { Switch } from "@/ui/switch";
import { Textarea } from "@/ui/textarea";
import { Text } from "@/ui/typography";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

type FieldType = {
	firstName?: string;
	lastName?: string;
	email?: string;
	phone?: string;
	position?: string;
	notes?: string;
};

export default function GeneralTab() {
	const staff = useStaffInfo();
	const { setStaffInfo } = useStaffActions();
	const form = useForm<FieldType>({
		defaultValues: {
			firstName: staff.firstName || "",
			lastName: staff.lastName || "",
			email: staff.email || "",
			phone: staff.phone || "",
			position: staff.position || "",
			notes: (staff as any).notes || "",
		},
	});

	const handleSave = async () => {
		if (!staff.id) return;
		try {
			const values = form.getValues();
			const updated = await staffService.updateStaff(staff.id, {
				firstName: values.firstName,
				lastName: values.lastName,
				email: values.email,
				phone: values.phone,
				position: values.position,
				notes: values.notes,
			});
			const data = (updated as any)?.data || updated;
			setStaffInfo({ ...staff, ...data } as any);
			toast.success("Account updated");
		} catch (err: any) {
			toast.error(err.message || "Failed to update");
		}
	};

	return (
		<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<div className="col-span-1">
				<Card className="flex-col items-center px-6! pb-10! pt-20!">
					<UploadAvatar defaultAvatar={(staff as any).avatar || staff.profileImage} />

					<div className="flex items-center py-6 gap-2 w-40">
						<Text variant="body1">Public Profile</Text>
						<Switch />
					</div>

					<Button variant="destructive" className="w-40">
						Delete User
					</Button>
				</Card>
			</div>
			<div className="col-span-1">
				<Card>
					<CardContent>
						<Form {...form}>
							<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
								<FormField
									control={form.control}
									name="firstName"
									render={({ field }) => (
										<FormItem>
											<FormLabel>First Name</FormLabel>
											<FormControl>
												<Input {...field} />
											</FormControl>
										</FormItem>
									)}
								/>
								<FormField
									control={form.control}
									name="lastName"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Last Name</FormLabel>
											<FormControl>
												<Input {...field} />
											</FormControl>
										</FormItem>
									)}
								/>
								<FormField
									control={form.control}
									name="email"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Email</FormLabel>
											<FormControl>
												<Input {...field} />
											</FormControl>
										</FormItem>
									)}
								/>
								<FormField
									control={form.control}
									name="phone"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Phone</FormLabel>
											<FormControl>
												<PhoneInput value={field.value || ""} onChange={field.onChange} placeholder="788 123 456" />
											</FormControl>
										</FormItem>
									)}
								/>
								<FormField
									control={form.control}
									name="position"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Position</FormLabel>
											<FormControl>
												<Input {...field} />
											</FormControl>
										</FormItem>
									)}
								/>
							</div>
							<div className="mt-4">
								<FormField
									control={form.control}
									name="notes"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Notes</FormLabel>
											<FormControl>
												<Textarea {...field} />
											</FormControl>
										</FormItem>
									)}
								/>
							</div>
						</Form>
					</CardContent>
					<CardFooter className="flex justify-end">
						<Button onClick={handleSave}>Save Changes</Button>
					</CardFooter>
				</Card>
			</div>
		</div>
	);
}
