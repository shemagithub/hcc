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
import deductionService, { type CreateDeductionRequest } from "@/api/services/deductionService";
import staffService from "@/api/services/staffService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";

export default function AddDeductionPage() {
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [staff, setStaff] = useState<any[]>([]);

	const [formData, setFormData] = useState<CreateDeductionRequest>({
		staffId: 0,
		deductionType: "tax",
		name: "",
		amount: 0,
		percentage: null,
		currency: "USD",
		paymentPeriod: null,
		effectiveDate: new Date().toISOString().split("T")[0],
		endDate: null,
		status: "active",
		description: null,
		notes: null,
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
		if (!formData.staffId || !formData.deductionType || !formData.name || !formData.amount || !formData.effectiveDate) {
			toast.error("Please fill in all required fields");
			return;
		}

		if (formData.amount <= 0) {
			toast.error("Amount must be greater than 0");
			return;
		}

		try {
			setIsSubmitting(true);
			await deductionService.createDeduction(formData);
			toast.success("Deduction created successfully");
			navigate("/finance/payroll/deductions");
		} catch (error: any) {
			console.error("Error creating deduction:", error);
			toast.error(error.message || "Failed to create deduction");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Add Deduction</h1>
					<Text className="text-gray-600 mt-1">Create a new payroll deduction</Text>
				</div>
				<Button variant="outline" onClick={() => navigate("/finance/payroll/deductions")}>
					<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
					Back to Deductions
				</Button>
			</div>

			<form onSubmit={handleSubmit}>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
					{/* Deduction Form */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:minus-circle-bold-duotone" size={20} />
								Deduction Details
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label htmlFor="staffId">Staff Member *</Label>
								<Select
									value={formData.staffId ? formData.staffId.toString() : "all"}
									onValueChange={(value) =>
										setFormData({ ...formData, staffId: value === "all" ? 0 : parseInt(value) })
									}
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
								<Label htmlFor="deductionType">Deduction Type *</Label>
								<Select
									value={formData.deductionType}
									onValueChange={(value: any) => setFormData({ ...formData, deductionType: value })}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select deduction type" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="tax">Tax</SelectItem>
										<SelectItem value="social">Social Security</SelectItem>
										<SelectItem value="benefit">Benefits</SelectItem>
										<SelectItem value="retirement">Retirement</SelectItem>
										<SelectItem value="other">Other</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div>
								<Label htmlFor="name">Deduction Name *</Label>
								<Input
									id="name"
									value={formData.name}
									onChange={(e) => setFormData({ ...formData, name: e.target.value })}
									placeholder="e.g., Federal Income Tax"
									required
								/>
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
									<Label htmlFor="percentage">Percentage (Optional)</Label>
									<Input
										id="percentage"
										type="number"
										step="0.01"
										min="0"
										max="100"
										value={formData.percentage || ""}
										onChange={(e) =>
											setFormData({ ...formData, percentage: e.target.value ? parseFloat(e.target.value) : null })
										}
										placeholder="e.g., 7.5"
									/>
								</div>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div>
									<Label htmlFor="effectiveDate">Effective Date *</Label>
									<Input
										id="effectiveDate"
										type="date"
										value={formData.effectiveDate}
										onChange={(e) => setFormData({ ...formData, effectiveDate: e.target.value })}
										required
									/>
								</div>
								<div>
									<Label htmlFor="endDate">End Date (Optional)</Label>
									<Input
										id="endDate"
										type="date"
										value={formData.endDate || ""}
										onChange={(e) => setFormData({ ...formData, endDate: e.target.value || null })}
									/>
								</div>
							</div>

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
								<Label htmlFor="description">Description (Optional)</Label>
								<Textarea
									id="description"
									value={formData.description || ""}
									onChange={(e) => setFormData({ ...formData, description: e.target.value || null })}
									placeholder="Additional details about this deduction"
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
									Deduction Type
								</Text>
								<Text className="font-semibold capitalize">{formData.deductionType}</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Deduction Name
								</Text>
								<Text className="font-semibold">{formData.name || "Not specified"}</Text>
							</div>

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Amount
								</Text>
								<Text className="font-semibold text-red-600">
									{formData.amount > 0 ? formatCurrency(formData.amount) : "Not specified"}
								</Text>
							</div>

							{formData.percentage && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										Percentage
									</Text>
									<Text className="font-semibold">{formData.percentage}%</Text>
								</div>
							)}

							<div className="p-4 bg-gray-50 rounded-lg space-y-2">
								<Text variant="body2" className="text-gray-600">
									Effective Date
								</Text>
								<Text className="font-semibold">
									{formData.effectiveDate ? new Date(formData.effectiveDate).toLocaleDateString() : "Not specified"}
								</Text>
							</div>

							{formData.endDate && (
								<div className="p-4 bg-gray-50 rounded-lg space-y-2">
									<Text variant="body2" className="text-gray-600">
										End Date
									</Text>
									<Text className="font-semibold">{new Date(formData.endDate).toLocaleDateString()}</Text>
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
											Create Deduction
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
