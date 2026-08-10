import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { Label } from "@/ui/label";
import { useNavigate, useParams } from "react-router";
import { Separator } from "@/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { toast } from "sonner";
import leaveRequestService, { type LeaveRequest } from "@/api/services/leaveRequestService";
import { usePortalBasePath, portalPath } from "@/hooks/use-portal-base-path";
import { useStaffInfo } from "@/store/staffStore";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Textarea } from "@/ui/textarea";
import {
	canManageLeaveStaff,
	getLeaveStatusLabel,
	getLeaveStatusVariant,
	getLeaveTypeLabel,
} from "@/utils/leave-utils";

export default function EmployeeLeaveDetailPage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const staff = useStaffInfo();
	const isManager = canManageLeaveStaff(staff);
	const { id } = useParams<{ id: string }>();
	const [request, setRequest] = useState<LeaveRequest | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [actionLoading, setActionLoading] = useState(false);
	const [rejectOpen, setRejectOpen] = useState(false);
	const [rejectReason, setRejectReason] = useState("");

	const leaveListPath = portalPath(portalBase, "/leave");
	const managePath = portalPath(portalBase, "/leave/manage");

	const loadRequest = useCallback(async () => {
		if (!id) return;
		try {
			setIsLoading(true);
			const response = await leaveRequestService.getLeaveRequestById(id);
			if (response?.success && response.data) {
				setRequest(response.data);
			} else {
				toast.error("Leave request not found");
				setTimeout(() => navigate(leaveListPath), 2000);
			}
		} catch (error: any) {
			console.error("Error loading leave request:", error);
			toast.error(
				error.response?.status === 404 ? "Leave request not found" : error.message || "Failed to load leave request",
			);
			setTimeout(() => navigate(leaveListPath), 2000);
		} finally {
			setIsLoading(false);
		}
	}, [id, leaveListPath, navigate]);

	useEffect(() => {
		loadRequest();
	}, [loadRequest]);

	const requestId = request?.dbId || request?.id;
	const isOwner = request && staff && (request.staffId === staff.id || request.staffId === staff.dbId);
	const canApprove = isManager && request?.status === "pending";
	const canCancel = isOwner && request?.status === "pending";

	const handleApprove = async () => {
		if (!requestId) return;
		try {
			setActionLoading(true);
			const response = await leaveRequestService.approveLeaveRequest(requestId);
			if (response.success) {
				toast.success("Leave request approved");
				loadRequest();
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to approve leave request");
		} finally {
			setActionLoading(false);
		}
	};

	const handleReject = async () => {
		if (!requestId || !rejectReason.trim()) {
			toast.error("Please provide a rejection reason");
			return;
		}
		try {
			setActionLoading(true);
			const response = await leaveRequestService.rejectLeaveRequest(requestId, rejectReason.trim());
			if (response.success) {
				toast.success("Leave request rejected");
				setRejectOpen(false);
				setRejectReason("");
				loadRequest();
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to reject leave request");
		} finally {
			setActionLoading(false);
		}
	};

	const handleCancel = async () => {
		if (!requestId) return;
		try {
			setActionLoading(true);
			const response = await leaveRequestService.updateLeaveRequest(requestId, { status: "cancelled" });
			if (response.success) {
				toast.success("Leave request cancelled");
				loadRequest();
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to cancel leave request");
		} finally {
			setActionLoading(false);
		}
	};

	if (isLoading) {
		return (
			<div className="space-y-6">
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-bold">Leave Request Details</h1>
						<Text className="text-gray-600 mt-1">Loading leave request information...</Text>
					</div>
					<Button variant="outline" onClick={() => navigate(leaveListPath)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Leave
					</Button>
				</div>
				<Card>
					<CardContent className="py-12">
						<div className="text-center">
							<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-4" />
							<Text className="text-muted-foreground">Loading leave request details...</Text>
						</div>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (!request) {
		return (
			<div className="space-y-6">
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-bold">Leave Request Details</h1>
						<Text className="text-gray-600 mt-1">Leave request not found</Text>
					</div>
					<Button variant="outline" onClick={() => navigate(leaveListPath)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Leave
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold">Leave Request: {request.id}</h1>
					<Text className="text-gray-600 mt-1">
						{request.staffName ? `Submitted by ${request.staffName}` : `Leave ID: ${request.id}`}
					</Text>
				</div>
				<div className="flex items-center gap-2">
					{canApprove && (
						<>
							<Button onClick={handleApprove} disabled={actionLoading}>
								<Icon icon="solar:check-circle-bold-duotone" size={16} className="mr-2" />
								Approve
							</Button>
							<Button variant="destructive" onClick={() => setRejectOpen(true)} disabled={actionLoading}>
								<Icon icon="solar:close-circle-bold-duotone" size={16} className="mr-2" />
								Reject
							</Button>
						</>
					)}
					{canCancel && (
						<Button variant="outline" onClick={handleCancel} disabled={actionLoading}>
							Cancel Request
						</Button>
					)}
					{isManager && (
						<Button variant="outline" onClick={() => navigate(managePath)}>
							Manage All
						</Button>
					)}
					<Button variant="outline" onClick={() => navigate(leaveListPath)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back
					</Button>
				</div>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Status</CardTitle>
					</CardHeader>
					<CardContent>
						<Badge variant={getLeaveStatusVariant(request.status)} className="text-sm">
							{getLeaveStatusLabel(request.status)}
						</Badge>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Leave Type</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-sm font-medium">{getLeaveTypeLabel(request.leaveType)}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Total Days</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-sm font-medium">{request.totalDays} days</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Requested Date</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-sm font-medium">
							{request.requestedDate ? new Date(request.requestedDate).toLocaleDateString() : "Not set"}
						</div>
					</CardContent>
				</Card>
			</div>

			<Tabs defaultValue="overview" className="w-full">
				<TabsList>
					<TabsTrigger value="overview">Overview</TabsTrigger>
					<TabsTrigger value="details">Details</TabsTrigger>
					<TabsTrigger value="approval">Approval Info</TabsTrigger>
				</TabsList>

				<TabsContent value="overview" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Leave Request Overview</CardTitle>
							<CardDescription>Basic information about this leave request</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Leave ID</Label>
									<div className="mt-1">
										<Text className="font-medium">{request.id}</Text>
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Status</Label>
									<div className="mt-1">
										<Badge variant={getLeaveStatusVariant(request.status)}>{getLeaveStatusLabel(request.status)}</Badge>
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Leave Type</Label>
									<div className="mt-1">
										<Text className="font-medium">{getLeaveTypeLabel(request.leaveType)}</Text>
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Total Days</Label>
									<div className="mt-1">
										<Text className="font-medium">{request.totalDays} days</Text>
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Start Date</Label>
									<div className="mt-1">
										<Text className="font-medium">
											{request.startDate ? new Date(request.startDate).toLocaleDateString() : "Not set"}
										</Text>
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">End Date</Label>
									<div className="mt-1">
										<Text className="font-medium">
											{request.endDate ? new Date(request.endDate).toLocaleDateString() : "Not set"}
										</Text>
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Requested By</Label>
									<div className="mt-1">
										<Text className="font-medium">{request.staffName || "Not specified"}</Text>
										{request.staffPosition && (
											<Text className="text-sm text-muted-foreground">({request.staffPosition})</Text>
										)}
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Department</Label>
									<div className="mt-1">
										<Text className="font-medium">{request.departmentName || "Not specified"}</Text>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="details" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Leave Request Details</CardTitle>
							<CardDescription>Detailed information about this leave request</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div>
								<Label className="text-sm font-medium text-muted-foreground">Reason</Label>
								<div className="mt-2 p-4 bg-muted rounded-lg">
									<Text className="whitespace-pre-wrap">{request.reason}</Text>
								</div>
							</div>

							{request.notes && (
								<>
									<Separator />
									<div>
										<Label className="text-sm font-medium text-muted-foreground">Additional Notes</Label>
										<div className="mt-2 p-4 bg-muted rounded-lg">
											<Text className="whitespace-pre-wrap">{request.notes}</Text>
										</div>
									</div>
								</>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="approval" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Approval Information</CardTitle>
							<CardDescription>Status and approval details for this leave request</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div className="space-y-4">
								{request.approvedByName && (
									<div className="flex items-start gap-4">
										<div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
											<Icon icon="solar:user-check-bold-duotone" className="h-5 w-5 text-green-600" />
										</div>
										<div className="flex-1">
											<Text className="font-medium">Reviewed By</Text>
											<Text className="text-sm text-muted-foreground">{request.approvedByName}</Text>
										</div>
									</div>
								)}

								{request.approvalDate && (
									<div className="flex items-start gap-4">
										<div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
											<Icon icon="solar:calendar-check-bold-duotone" className="h-5 w-5 text-green-600" />
										</div>
										<div className="flex-1">
											<Text className="font-medium">Review Date</Text>
											<Text className="text-sm text-muted-foreground">
												{new Date(request.approvalDate).toLocaleDateString()}
											</Text>
										</div>
									</div>
								)}

								{request.rejectionReason && (
									<div className="flex items-start gap-4">
										<div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
											<Icon icon="solar:close-circle-bold-duotone" className="h-5 w-5 text-red-600" />
										</div>
										<div className="flex-1">
											<Text className="font-medium">Rejection Reason</Text>
											<div className="mt-1 p-3 bg-red-50 rounded-lg">
												<Text className="text-sm">{request.rejectionReason}</Text>
											</div>
										</div>
									</div>
								)}
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			<Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Reject Leave Request</DialogTitle>
						<DialogDescription>Provide a reason for rejecting this leave request.</DialogDescription>
					</DialogHeader>
					<div className="space-y-2">
						<Label htmlFor="rejectReason">Rejection Reason *</Label>
						<Textarea
							id="rejectReason"
							value={rejectReason}
							onChange={(e) => setRejectReason(e.target.value)}
							placeholder="Explain why this leave request is being rejected"
							rows={4}
						/>
					</div>
					<DialogFooter>
						<Button variant="outline" onClick={() => setRejectOpen(false)}>
							Cancel
						</Button>
						<Button variant="destructive" onClick={handleReject} disabled={actionLoading}>
							Reject Request
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
