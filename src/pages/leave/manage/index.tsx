import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import leaveRequestService, { type LeaveRequest } from "@/api/services/leaveRequestService";
import { usePortalBasePath, portalPath } from "@/hooks/use-portal-base-path";
import { useRoleAccess } from "@/hooks/use-role-access";
import { useStaffInfo } from "@/store/staffStore";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Textarea } from "@/ui/textarea";
import { Text } from "@/ui/typography";
import {
	calculateLeaveDays,
	getLeaveStatusLabel,
	getLeaveStatusVariant,
	getLeaveTypeLabel,
	canManageLeaveStaff,
	summarizeLeaveStats,
} from "@/utils/leave-utils";

export default function LeaveManagementPage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const staff = useStaffInfo();
	const { canApprove, canManage, isSuperAdmin } = useRoleAccess();
	const canManageLeave = isSuperAdmin || canApprove("leave") || canManage("leave") || canManageLeaveStaff(staff);
	const [requests, setRequests] = useState<LeaveRequest[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [searchTerm, setSearchTerm] = useState("");
	const [typeFilter, setTypeFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);
	const [rejectReason, setRejectReason] = useState("");
	const [rejectOpen, setRejectOpen] = useState(false);
	const [actionLoading, setActionLoading] = useState(false);

	const loadRequests = useCallback(async () => {
		try {
			setIsLoading(true);
			const params: { limit: number; status?: string; leaveType?: string } = { limit: 1000 };
			if (statusFilter !== "all") params.status = statusFilter;
			if (typeFilter !== "all") params.leaveType = typeFilter;

			const response = await leaveRequestService.getLeaveRequests(params);
			setRequests(response.success && Array.isArray(response.data) ? response.data : []);
		} catch (error: any) {
			console.error("Error loading leave requests:", error);
			toast.error(error.message || "Failed to load leave requests");
			setRequests([]);
		} finally {
			setIsLoading(false);
		}
	}, [statusFilter, typeFilter]);

	useEffect(() => {
		loadRequests();
	}, [loadRequests]);

	const filteredRequests = requests.filter((request) => {
		if (!searchTerm.trim()) return true;
		const term = searchTerm.toLowerCase();
		return (
			request.reason?.toLowerCase().includes(term) ||
			request.staffName?.toLowerCase().includes(term) ||
			request.departmentName?.toLowerCase().includes(term) ||
			request.id?.toLowerCase().includes(term)
		);
	});

	const stats = summarizeLeaveStats(requests);

	const handleApprove = async (request: LeaveRequest) => {
		const requestId = request.dbId || request.id;
		if (!requestId) return;

		try {
			setActionLoading(true);
			const response = await leaveRequestService.approveLeaveRequest(requestId);
			if (response.success) {
				toast.success("Leave request approved");
				loadRequests();
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to approve leave request");
		} finally {
			setActionLoading(false);
		}
	};

	const handleReject = async () => {
		if (!selectedRequest) return;
		if (!rejectReason.trim()) {
			toast.error("Please provide a rejection reason");
			return;
		}

		const requestId = selectedRequest.dbId || selectedRequest.id;
		if (!requestId) return;

		try {
			setActionLoading(true);
			const response = await leaveRequestService.rejectLeaveRequest(requestId, rejectReason.trim());
			if (response.success) {
				toast.success("Leave request rejected");
				setRejectOpen(false);
				setRejectReason("");
				setSelectedRequest(null);
				loadRequests();
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to reject leave request");
		} finally {
			setActionLoading(false);
		}
	};

	const openRejectDialog = (request: LeaveRequest) => {
		setSelectedRequest(request);
		setRejectReason("");
		setRejectOpen(true);
	};

	if (!canManageLeave) {
		return (
			<div className="space-y-6">
				<Card>
					<CardContent className="py-12 text-center">
						<Icon icon="solar:lock-bold-duotone" size={48} className="mx-auto mb-4 opacity-50" />
						<Text className="text-muted-foreground">
							You do not have permission to manage team leave requests. Contact your administrator.
						</Text>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Leave Management</h1>
					<Text className="text-gray-600 mt-1">Review, approve, and manage employee leave requests</Text>
				</div>
				<Button variant="outline" onClick={loadRequests} disabled={isLoading}>
					<Icon icon="solar:refresh-bold-duotone" size={16} className="mr-2" />
					Refresh
				</Button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Total Requests</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-amber-600">{stats.pending}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Approved</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{stats.approved}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Rejected</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{stats.rejected}</div>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>All Leave Requests</CardTitle>
					<CardDescription>Filter and take action on team leave requests</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex items-center gap-4 mb-4">
						<div className="flex-1">
							<Input
								placeholder="Search by employee, department, reason, or ID..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
						<div className="w-48">
							<Select value={typeFilter} onValueChange={setTypeFilter}>
								<SelectTrigger>
									<SelectValue placeholder="Filter by type" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Types</SelectItem>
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
						<div className="w-48">
							<Select value={statusFilter} onValueChange={setStatusFilter}>
								<SelectTrigger>
									<SelectValue placeholder="Filter by status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Status</SelectItem>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="rejected">Rejected</SelectItem>
									<SelectItem value="cancelled">Cancelled</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>

					{isLoading ? (
						<div className="text-center py-8">
							<Icon icon="solar:loading-bold-duotone" className="h-6 w-6 animate-spin mx-auto mb-2" />
							<Text className="text-muted-foreground">Loading leave requests...</Text>
						</div>
					) : filteredRequests.length === 0 ? (
						<div className="text-center py-8 text-muted-foreground">
							<Icon icon="solar:calendar-bold-duotone" size={48} className="mx-auto mb-2 opacity-50" />
							<p>No leave requests found.</p>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Leave ID</TableHead>
									<TableHead>Employee</TableHead>
									<TableHead>Department</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Dates</TableHead>
									<TableHead>Days</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredRequests.map((request) => (
									<TableRow key={request.id || request.dbId}>
										<TableCell className="font-medium">{request.id}</TableCell>
										<TableCell>
											<div>{request.staffName || "—"}</div>
											<Text className="text-xs text-muted-foreground">{request.staffPosition || ""}</Text>
										</TableCell>
										<TableCell>{request.departmentName || "—"}</TableCell>
										<TableCell>
											<Badge variant="secondary">{getLeaveTypeLabel(request.leaveType)}</Badge>
										</TableCell>
										<TableCell>
											<div className="text-sm">
												{request.startDate ? new Date(request.startDate).toLocaleDateString() : "—"}
												{" – "}
												{request.endDate ? new Date(request.endDate).toLocaleDateString() : "—"}
											</div>
										</TableCell>
										<TableCell>
											{request.totalDays || calculateLeaveDays(request.startDate, request.endDate)} days
										</TableCell>
										<TableCell>
											<Badge variant={getLeaveStatusVariant(request.status)}>
												{getLeaveStatusLabel(request.status)}
											</Badge>
										</TableCell>
										<TableCell>
											<div className="flex items-center gap-1">
												<Button
													variant="ghost"
													size="sm"
													onClick={() => {
														const requestId = request.dbId || request.id;
														if (requestId) {
															navigate(portalPath(portalBase, `/leave/${requestId}`));
														}
													}}
												>
													<Icon icon="solar:eye-bold-duotone" className="h-4 w-4" />
												</Button>
												{request.status === "pending" && (
													<>
														<Button
															variant="ghost"
															size="sm"
															className="text-green-600"
															disabled={actionLoading}
															onClick={() => handleApprove(request)}
														>
															<Icon icon="solar:check-circle-bold-duotone" className="h-4 w-4" />
														</Button>
														<Button
															variant="ghost"
															size="sm"
															className="text-red-600"
															disabled={actionLoading}
															onClick={() => openRejectDialog(request)}
														>
															<Icon icon="solar:close-circle-bold-duotone" className="h-4 w-4" />
														</Button>
													</>
												)}
											</div>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>

			<Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Reject Leave Request</DialogTitle>
						<DialogDescription>
							Provide a reason for rejecting {selectedRequest?.staffName}&apos;s leave request ({selectedRequest?.id}).
						</DialogDescription>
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
