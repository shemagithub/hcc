import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useNavigate } from "react-router";
import { useCallback, useEffect, useState } from "react";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import leaveRequestService, { type LeaveRequest } from "@/api/services/leaveRequestService";
import { usePortalBasePath, portalPath } from "@/hooks/use-portal-base-path";
import { useStaffInfo } from "@/store/staffStore";
import {
	calculateLeaveDays,
	canManageLeaveStaff,
	getLeaveStatusLabel,
	getLeaveStatusVariant,
	getLeaveTypeLabel,
	summarizeLeaveStats,
} from "@/utils/leave-utils";

export default function EmployeeLeavePage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const staff = useStaffInfo();
	const isManager = canManageLeaveStaff(staff);
	const [searchTerm, setSearchTerm] = useState("");
	const [typeFilter, setTypeFilter] = useState("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [requests, setRequests] = useState<LeaveRequest[]>([]);
	const [isLoading, setIsLoading] = useState(false);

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
		const matchesSearch =
			!searchTerm ||
			request.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			request.staffName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			request.id?.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesType = typeFilter === "all" || request.leaveType === typeFilter;
		const matchesStatus = statusFilter === "all" || request.status === statusFilter;
		return matchesSearch && matchesType && matchesStatus;
	});

	const stats = summarizeLeaveStats(requests);

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Leave & Availability</h1>
					<Text className="text-gray-600 mt-1">
						{isManager
							? "View your leave requests and manage team availability"
							: "Manage your leave requests and availability"}
					</Text>
				</div>
				<div className="flex items-center gap-3">
					{isManager && (
						<Button variant="outline" onClick={() => navigate(portalPath(portalBase, "/leave/manage"))}>
							<Icon icon="solar:users-group-rounded-bold-duotone" size={16} className="mr-2" />
							Manage Team Leave
						</Button>
					)}
					<Button onClick={() => navigate(portalPath(portalBase, "/leave/request"))}>
						<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
						Request Leave
					</Button>
				</div>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">My Requests</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Pending</CardTitle>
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
						<CardTitle className="text-sm font-medium">Total Days</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.totalDays}</div>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Leave Requests</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="space-y-4 mb-4">
						<div className="flex items-center gap-4">
							<div className="flex-1">
								<Input
									placeholder="Search by reason, ID, or name..."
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
							<Button variant="outline" onClick={loadRequests} disabled={isLoading}>
								<Icon icon="solar:refresh-bold-duotone" size={16} />
							</Button>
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
							<p>No leave requests found. Create your first leave request!</p>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Leave ID</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Start Date</TableHead>
									<TableHead>End Date</TableHead>
									<TableHead>Days</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Requested Date</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredRequests.map((request) => (
									<TableRow key={request.id || request.dbId}>
										<TableCell className="font-medium">{request.id}</TableCell>
										<TableCell>
											<Badge variant="secondary">{getLeaveTypeLabel(request.leaveType)}</Badge>
										</TableCell>
										<TableCell>
											{request.startDate ? new Date(request.startDate).toLocaleDateString() : "N/A"}
										</TableCell>
										<TableCell>{request.endDate ? new Date(request.endDate).toLocaleDateString() : "N/A"}</TableCell>
										<TableCell>
											<Text className="font-medium">
												{request.totalDays || calculateLeaveDays(request.startDate, request.endDate)} days
											</Text>
										</TableCell>
										<TableCell>
											<Badge variant={getLeaveStatusVariant(request.status)}>
												{getLeaveStatusLabel(request.status)}
											</Badge>
										</TableCell>
										<TableCell>
											{request.requestedDate ? new Date(request.requestedDate).toLocaleDateString() : "N/A"}
										</TableCell>
										<TableCell>
											<Button
												variant="ghost"
												size="sm"
												onClick={() => {
													const requestIdToUse = request.dbId || request.id;
													if (requestIdToUse) {
														navigate(portalPath(portalBase, `/leave/${requestIdToUse}`));
													}
												}}
											>
												<Icon icon="solar:eye-bold-duotone" className="h-4 w-4 mr-1" />
												View
											</Button>
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
