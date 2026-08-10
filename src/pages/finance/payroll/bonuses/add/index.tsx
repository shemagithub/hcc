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
import bonusService, { type CreateBonusRequest } from "@/api/services/bonusService";
import staffService from "@/api/services/staffService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

export default function AddBonusPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [staff, setStaff] = useState<any[]>([]);

	const [formData, setFormData] = useState<CreateBonusRequest>({
		staffId: 0,
		bonusType: "performance",
		amount: 0,
		currency: "USD",
		paymentPeriod: null,
		paymentDate: null,
		status: "pending",
		description: null,
		notes: null,
		approvedBy: null,
		approvedByName: null,
		approvalDate: null,
	});

	useEffect(() => {
		loadStaff();
	}, []);

	const loadStaff = async () => {
		try {
			setIsLoadingStaff(true);
			const response = await staffService.getStaffList({ limit: 1000 });
			if (response.success && response.data) {
				setStaff(response.data);
			}
		} catch (error: any) {
			console.error("Error loading staff:", error);
			toast.error("Failed to load staff");
		} finally {
			setIsLoadingStaff(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validation
		if (!formData.staffId || !formData.bonusType || !formData.amount) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (formData.amount <= 0) {
			toast.error("Amount must be greater than 0");
			return;
		}

		try {
			setIsSubmitting(true);
			await bonusService.createBonus(formData);
			toast.success("Bonus created successfully");
			navigate("/finance/payroll/bonuses");
		} catch (error: any) {
			console.error("Error creating bonus:", error);
			toast.error(error.message || "Failed to create bonus");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Add Bonus</h1>
					<Text className="text-gray-600 mt-1">Create a new staff bonus</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/payroll/bonuses")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
					Back to Bonuses
				</Button>
			</div>

			<form onSubmit={handleSubmit}>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Bonus Form */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:add-circle-bold-duotone" size={20} />
								Bonus Details
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="staffId">Staff Member *</Label>
								<Select
									value={formData.staffId ? formData.staffId.toString() : "all"}
									onValueChange={(value) => setFormData({ ...formData, staffId: parseInt(value) })}
									disabled={isLoadingStaff}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select staff member" />
									</SelectTrigger>
									<SelectContent>
										{staff
											.filter((member) => member.id)
											.map((member) => (
												<SelectItem key={member.id} value={String(member.id)}>
													{member.firstName} {member.lastName} - {member.position}
												</SelectItem>
											))}
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="bonusType">Bonus Type *</Label>
								<Select
									value={formData.bonusType}
									onValueChange={(value: any) => setFormData({ ...formData, bonusType: value })}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select bonus type" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="performance">Performance</SelectItem>
										<SelectItem value="holiday">Holiday</SelectItem>
										<SelectItem value="project">Project</SelectItem>
										<SelectItem value="retention">Retention</SelectItem>
										<SelectItem value="referral">Referral</SelectItem>
										<SelectItem value="other">Other</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="amount">Bonus Amount *</Label>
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

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="paymentPeriod">Payment Period (Optional)</Label>
									<Input
										id="paymentPeriod"
										value={formData.paymentPeriod || ""}
										onChange={(e) => setFormData({ ...formData, paymentPeriod: e.target.value || null })}
										placeholder="e.g., 2024-01"
									/>
								</div>
								<div>
									<Label htmlFor="paymentDate">Payment Date (Optional)</Label>
									<Input
										id="paymentDate"
										type="date"
										value={formData.paymentDate || ""}
										onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value || null })}
									/>
								</div>
							</div>

							<div>
								<Label htmlFor="status">Status</Label>
								<Select
									value={formData.status}
									onValueChange={(value: any) => setFormData({ ...formData, status: value })}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select status" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="pending">Pending</SelectItem>
										<SelectItem value="approved">Approved</SelectItem>
										<SelectItem value="paid">Paid</SelectItem>
										<SelectItem value="cancelled">Cancelled</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="description">Description (Optional)</Label>
								<Textarea
									id="description"
									value={formData.description || ""}
									onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
									placeholder="Reason for this bonus"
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
									Staff Member
								</Text>
								<Text className="font-semibold">
									{staff.find((s) => s.id === formData.staffId)
										? `${staff.find((s) => s.id === formData.staffId)?.firstName} ${staff.find((s) => s.id === formData.staffId)?.lastName}`
										: "Not selected"}
								</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Bonus Type
								</Text>
								<Text className="font-semibold capitalize">{formData.bonusType}</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Bonus Amount
								</Text>
								<Text className="font-semibold text-green-600 text-xl">
									{formData.amount > 0 ? formatCurrency(formData.amount) : "Not specified"}
								</Text>
							</div>

							{formData.paymentPeriod && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Payment Period
									</Text>
									<Text className="font-semibold">{formData.paymentPeriod}</Text>
								</div>
							)}

							{formData.paymentDate && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Payment Date
									</Text>
									<Text className="font-semibold">{new Date(formData.paymentDate).toLocaleDateString()}</Text>
								</div>
							)}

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
											Create Bonus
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
