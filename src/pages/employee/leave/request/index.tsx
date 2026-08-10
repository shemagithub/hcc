import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useNavigate } from "react-router";
import { useState } from "react";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import leaveRequestService, { type CreateLeaveRequestRequest } from "@/api/services/leaveRequestService";
import { usePortalBasePath, portalPath } from "@/hooks/use-portal-base-path";

export default function EmployeeRequestLeavePage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [formData, setFormData] = useState<CreateLeaveRequestRequest>({
		leaveType: "annual",
		startDate: "",
		endDate: "",
		totalDays: undefined,
		reason: "",
		status: "pending",
		notes: "",
	});
	const [isLoading, setIsLoading] = useState(false);
	const [calculatedDays, setCalculatedDays] = useState<number>(0);

	// Calculate days when dates change
	const handleDateChange = (field: "startDate" | "endDate", value: string) => {
		setFormData({ ...formData, [field]: value });

		if (field === "startDate" && formData.endDate) {
			const days = calculateDays(value, formData.endDate);
			setCalculatedDays(days);
			setFormData((prev) => ({ ...prev, [field]: value, totalDays: days }));
		} else if (field === "endDate" && formData.startDate) {
			const days = calculateDays(formData.startDate, value);
			setCalculatedDays(days);
			setFormData((prev) => ({ ...prev, [field]: value, totalDays: days }));
		} else if (field === "startDate" && !formData.endDate) {
			setCalculatedDays(0);
		} else if (field === "endDate" && !formData.startDate) {
			setCalculatedDays(0);
		}
	};

	const calculateDays = (startDate: string, endDate: string): number => {
		if (!startDate || !endDate) return 0;
		const start = new Date(startDate);
		const end = new Date(endDate);
		if (end < start) return 0;
		const diffTime = Math.abs(end.getTime() - start.getTime());
		const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; // Include both start and end days
		return diffDays;
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			setIsLoading(true);

			// Validate required fields
			if (!formData.leaveType) {
				toast.error("Please select a leave type");
				setIsLoading(false);
				return;
			}

			if (!formData.startDate) {
				toast.error("Start date is required");
				setIsLoading(false);
				return;
			}

			if (!formData.endDate) {
				toast.error("End date is required");
				setIsLoading(false);
				return;
			}

			// Validate that end date is not before start date
			if (new Date(formData.endDate) < new Date(formData.startDate)) {
				toast.error("End date cannot be before start date");
				setIsLoading(false);
				return;
			}

			if (!formData.reason || !formData.reason.trim()) {
				toast.error("Reason is required");
				setIsLoading(false);
				return;
			}

			// Calculate total days if not provided
			let totalDays = formData.totalDays;
			if (!totalDays || totalDays <= 0) {
				totalDays = calculateDays(formData.startDate, formData.endDate);
				if (totalDays <= 0) {
					toast.error("Invalid date range");
					setIsLoading(false);
					return;
				}
			}

			// Prepare request data
			const requestData: CreateLeaveRequestRequest = {
				leaveType: formData.leaveType,
				startDate: formData.startDate.trim(),
				endDate: formData.endDate.trim(),
				totalDays: totalDays,
				reason: formData.reason.trim(),
				status: formData.status || "pending",
				notes: formData.notes && formData.notes.trim() ? formData.notes.trim() : undefined,
			};

			console.log("Submitting leave request with data:", requestData);

			const response = await leaveRequestService.createLeaveRequest(requestData);

			if (response.success) {
				toast.success("Leave request submitted successfully!");
				// Reset form
				setFormData({
					leaveType: "annual",
					startDate: "",
					endDate: "",
					totalDays: undefined,
					reason: "",
					status: "pending",
					notes: "",
				});
				setCalculatedDays(0);
				navigate(portalPath(portalBase, "/leave"));
			} else {
				toast.error(response.message || "Failed to submit leave request");
			}
		} catch (error: any) {
			console.error("Error submitting leave request:", error);
			toast.error(error.message || "Failed to submit leave request. Please try again.");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Request Leave</h1>
					<Text className="text-gray-600 mt-1">Submit a new leave request</Text>
				</div>
				<Button variant="outline" onClick={() => navigate(portalPath(portalBase, "/leave"))}>
					<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
					Back to Leave
				</Button>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Leave Request Form</CardTitle>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="leaveType">Leave Type *</Label>
								<Select
									value={formData.leaveType}
									onValueChange={(value) => setFormData({ ...formData, leaveType: value as any })}
								>
									<SelectTrigger id="leaveType">
										<SelectValue placeholder="Select leave type" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="annual">Annual Leave</SelectItem>
										<SelectItem value="sick">Sick Leave</SelectItem>
										<SelectItem value="personal">Personal Leave</SelectItem>
										<SelectItem value="maternity">Maternity Leave</SelectItem>
										<SelectItem value="paternity">Paternity Leave</SelectItem>
										<SelectItem value="unpaid">Unpaid Leave</SelectItem>
										<SelectItem value="other">Other</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="totalDays">Total Days</Label>
								<Input
									id="totalDays"
									type="number"
									min="0.5"
									step="0.5"
									value={calculatedDays > 0 ? calculatedDays : formData.totalDays || ""}
									onChange={(e) =>
										setFormData({ ...formData, totalDays: e.target.value ? parseFloat(e.target.value) : undefined })
									}
									placeholder="Auto-calculated"
									disabled={calculatedDays > 0}
								/>
								<Text className="text-xs text-muted-foreground">
									{calculatedDays > 0 ? `Auto-calculated: ${calculatedDays} days` : "Will be calculated from dates"}
								</Text>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="startDate">Start Date *</Label>
								<Input
									id="startDate"
									type="date"
									value={formData.startDate}
									onChange={(e) => handleDateChange("startDate", e.target.value)}
									required
									min={new Date().toISOString().split("T")[0]}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="endDate">End Date *</Label>
								<Input
									id="endDate"
									type="date"
									value={formData.endDate}
									onChange={(e) => handleDateChange("endDate", e.target.value)}
									required
									min={formData.startDate || new Date().toISOString().split("T")[0]}
								/>
							</div>
						</div>

						<div className="space-y-2">
							<Label htmlFor="reason">Reason *</Label>
							<Textarea
								id="reason"
								value={formData.reason}
								onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
								placeholder="Enter reason for leave"
								rows={4}
								required
							/>
						</div>

						<div className="space-y-2">
							<Label htmlFor="notes">Additional Notes</Label>
							<Textarea
								id="notes"
								value={formData.notes || ""}
								onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
								placeholder="Any additional notes or comments"
								rows={3}
							/>
						</div>

						<div className="flex justify-end gap-2 pt-4">
							<Button type="button" variant="outline" onClick={() => navigate(portalPath(portalBase, "/leave"))}>
								Cancel
							</Button>
							<Button type="submit" disabled={isLoading}>
								{isLoading ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="h-4 w-4 mr-2 animate-spin" />
										Submitting...
									</>
								) : (
									<>
										<Icon icon="solar:check-circle-bold-duotone" className="h-4 w-4 mr-2" />
										Submit Request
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
