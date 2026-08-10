import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Textarea } from "@/ui/textarea";
import fundRequestService, { type FundRequest } from "@/api/services/fundRequestService";
import projectService, { type Project } from "@/api/services/projectService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { resolveProjectDbId } from "@/utils/project-utils";

const statusColors = {
	pending: "secondary",
	under_review: "warning",
	approved: "success",
	rejected: "destructive",
	disbursed: "default",
} as const;

const priorityColors = {
	low: "secondary",
	medium: "default",
	high: "warning",
	urgent: "destructive",
} as const;

const emptyForm = {
	projectId: "",
	title: "",
	requestedAmount: "",
	purpose: "",
	justification: "",
	priority: "medium" as FundRequest["priority"],
};

export default function FundRequestsPage() {
	const { formatCurrency } = useCurrencyFormat();
	const [requests, setRequests] = useState<FundRequest[]>([]);
	const [projects, setProjects] = useState<Project[]>([]);
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [selectedRequest, setSelectedRequest] = useState<FundRequest | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [createOpen, setCreateOpen] = useState(false);
	const [form, setForm] = useState(emptyForm);

	const loadFundRequests = useCallback(async () => {
		try {
			setIsLoading(true);
			const params: { limit: number; status?: string } = { limit: 500 };
			if (statusFilter !== "all") params.status = statusFilter;

			const response = await fundRequestService.getFundRequests(params);
			if (response.success && Array.isArray(response.data)) {
				setRequests(response.data);
			} else {
				setRequests([]);
			}
		} catch (error: any) {
			console.error("Error loading fund requests:", error);
			toast.error(error.message || "Failed to load fund requests");
			setRequests([]);
		} finally {
			setIsLoading(false);
		}
	}, [statusFilter]);

	const loadProjects = useCallback(async () => {
		try {
			const response = await projectService.getProjects({ limit: 500 });
			if (response.success && Array.isArray(response.data)) {
				setProjects(response.data);
			}
		} catch (error) {
			console.error("Error loading projects:", error);
		}
	}, []);

	useEffect(() => {
		loadFundRequests();
	}, [loadFundRequests]);

	useEffect(() => {
		loadProjects();
	}, [loadProjects]);

	const filteredRequests = requests.filter((request) => {
		if (!searchTerm.trim()) return true;
		const term = searchTerm.toLowerCase();
		return (
			request.title?.toLowerCase().includes(term) ||
			request.projectName?.toLowerCase().includes(term) ||
			request.requestedByName?.toLowerCase().includes(term) ||
			request.id?.toLowerCase().includes(term)
		);
	});

	const totalRequested = filteredRequests.reduce((sum, request) => sum + (request.requestedAmount || 0), 0);
	const totalApproved = filteredRequests.reduce((sum, request) => sum + (request.approvedAmount || 0), 0);
	const pendingRequests = filteredRequests.filter((request) => request.status === "pending").length;
	const approvedRequests = filteredRequests.filter((request) => request.status === "approved").length;
	const disbursedRequests = filteredRequests.filter((request) => request.status === "disbursed").length;

	const getStatusLabel = (status: string) =>
		status
			.split("_")
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(" ");

	const getPriorityLabel = (priority: string) => priority.charAt(0).toUpperCase() + priority.slice(1);

	const getApprovalRate = () => {
		const total = filteredRequests.length;
		const approvedCount = approvedRequests + disbursedRequests;
		return total > 0 ? Math.round((approvedCount / total) * 100) : 0;
	};

	const handleCreate = async () => {
		const projectId = parseInt(form.projectId, 10);
		const requestedAmount = parseFloat(form.requestedAmount);

		if (!projectId || !form.title.trim() || !form.purpose.trim() || !form.justification.trim()) {
			toast.error("Please fill in project, title, amount, purpose, and justification");
			return;
		}
		if (Number.isNaN(requestedAmount) || requestedAmount <= 0) {
			toast.error("Requested amount must be greater than zero");
			return;
		}

		try {
			setIsSubmitting(true);
			const response = await fundRequestService.createFundRequest({
				projectId,
				title: form.title.trim(),
				requestedAmount,
				purpose: form.purpose.trim(),
				justification: form.justification.trim(),
				priority: form.priority,
				status: "pending",
			});

			if (response.success) {
				toast.success("Fund request submitted successfully");
				setCreateOpen(false);
				setForm(emptyForm);
				await loadFundRequests();
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to submit fund request");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Fund Requests</h1>
					<p className="text-muted-foreground">Manage and track project funding requests and approvals</p>
				</div>
				<Dialog open={createOpen} onOpenChange={setCreateOpen}>
					<DialogTrigger asChild>
						<Button>
							<Icon icon="solar:add-circle-bold-duotone" className="mr-2 h-4 w-4" />
							New Fund Request
						</Button>
					</DialogTrigger>
					<DialogContent className="max-w-lg">
						<DialogHeader>
							<DialogTitle>New Fund Request</DialogTitle>
							<DialogDescription>Submit a funding request for a project</DialogDescription>
						</DialogHeader>
						<div className="space-y-4">
							<div className="space-y-2">
								<Label>Project</Label>
								<Select
									value={form.projectId}
									onValueChange={(value) => setForm((prev) => ({ ...prev, projectId: value }))}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select project" />
									</SelectTrigger>
									<SelectContent>
										{projects.map((project) => {
											const dbId = resolveProjectDbId(project);
											if (!dbId) return null;
											return (
												<SelectItem key={dbId} value={String(dbId)}>
													{project.name}
												</SelectItem>
											);
										})}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>Title</Label>
								<Input
									value={form.title}
									onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
									placeholder="e.g. Equipment purchase for phase 1"
								/>
							</div>
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label>Requested Amount</Label>
									<Input
										type="number"
										min="0"
										step="0.01"
										value={form.requestedAmount}
										onChange={(e) => setForm((prev) => ({ ...prev, requestedAmount: e.target.value }))}
										placeholder="0.00"
									/>
								</div>
								<div className="space-y-2">
									<Label>Priority</Label>
									<Select
										value={form.priority}
										onValueChange={(value) =>
											setForm((prev) => ({ ...prev, priority: value as FundRequest["priority"] }))
										}
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="low">Low</SelectItem>
											<SelectItem value="medium">Medium</SelectItem>
											<SelectItem value="high">High</SelectItem>
											<SelectItem value="urgent">Urgent</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>
							<div className="space-y-2">
								<Label>Purpose</Label>
								<Textarea
									value={form.purpose}
									onChange={(e) => setForm((prev) => ({ ...prev, purpose: e.target.value }))}
									placeholder="What will the funds be used for?"
									rows={2}
								/>
							</div>
							<div className="space-y-2">
								<Label>Justification</Label>
								<Textarea
									value={form.justification}
									onChange={(e) => setForm((prev) => ({ ...prev, justification: e.target.value }))}
									placeholder="Why is this funding needed?"
									rows={3}
								/>
							</div>
						</div>
						<DialogFooter>
							<Button variant="outline" onClick={() => setCreateOpen(false)} disabled={isSubmitting}>
								Cancel
							</Button>
							<Button onClick={handleCreate} disabled={isSubmitting}>
								{isSubmitting ? "Submitting..." : "Submit Request"}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>

			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Requests</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{filteredRequests.length}</div>
						<p className="text-xs text-muted-foreground">{pendingRequests} pending approval</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Requested</CardTitle>
						<Icon icon="solar:dollar-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{formatCurrency(totalRequested)}</div>
						<p className="text-xs text-muted-foreground">{formatCurrency(totalApproved)} approved</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Approval Rate</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{getApprovalRate()}%</div>
						<p className="text-xs text-muted-foreground">{approvedRequests + disbursedRequests} approved</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Disbursed</CardTitle>
						<Icon icon="solar:card-send-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{disbursedRequests}</div>
						<p className="text-xs text-muted-foreground">Funds released</p>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Fund Requests</CardTitle>
					<CardDescription>Track all funding requests and their approval status</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex items-center space-x-2 mb-4">
						<Input
							placeholder="Search fund requests..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="max-w-sm"
						/>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="w-[180px]">
								<SelectValue placeholder="Filter by status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Status</SelectItem>
								<SelectItem value="pending">Pending</SelectItem>
								<SelectItem value="under_review">Under Review</SelectItem>
								<SelectItem value="approved">Approved</SelectItem>
								<SelectItem value="rejected">Rejected</SelectItem>
								<SelectItem value="disbursed">Disbursed</SelectItem>
							</SelectContent>
						</Select>
						<Button variant="outline" size="sm" onClick={loadFundRequests}>
							<Icon icon="solar:refresh-bold-duotone" className="h-4 w-4 mr-1" />
							Refresh
						</Button>
					</div>

					{isLoading ? (
						<div className="py-12 text-center text-muted-foreground">
							<Icon icon="solar:loading-circle-bold-duotone" size={28} className="animate-spin mx-auto mb-2" />
							Loading fund requests...
						</div>
					) : filteredRequests.length === 0 ? (
						<div className="py-12 text-center text-muted-foreground">
							<Icon icon="solar:wallet-money-bold-duotone" size={40} className="mx-auto mb-3 opacity-50" />
							<p>No fund requests found.</p>
							<p className="text-sm mt-1">Submit a new fund request to get started.</p>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Request</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Priority</TableHead>
									<TableHead>Requested By</TableHead>
									<TableHead>Date</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredRequests.map((request) => (
									<TableRow key={request.dbId || request.id}>
										<TableCell>
											<div>
												<div className="font-medium">{request.title}</div>
												<div className="text-sm text-muted-foreground">{request.id}</div>
											</div>
										</TableCell>
										<TableCell>{request.projectName || "N/A"}</TableCell>
										<TableCell>
											<div className="space-y-1">
												<div className="font-medium">{formatCurrency(request.requestedAmount)}</div>
												{(request.approvedAmount || 0) > 0 && (
													<div className="text-sm text-green-600">
														Approved: {formatCurrency(request.approvedAmount)}
													</div>
												)}
											</div>
										</TableCell>
										<TableCell>
											<Badge variant={statusColors[request.status]}>{getStatusLabel(request.status)}</Badge>
										</TableCell>
										<TableCell>
											<Badge variant={priorityColors[request.priority]}>{getPriorityLabel(request.priority)}</Badge>
										</TableCell>
										<TableCell>{request.requestedByName || "N/A"}</TableCell>
										<TableCell>
											<div className="text-sm">
												<div>Request: {request.requestDate || "N/A"}</div>
												{request.approvalDate && (
													<div className="text-muted-foreground">Approval: {request.approvalDate}</div>
												)}
											</div>
										</TableCell>
										<TableCell>
											<Dialog>
												<DialogTrigger asChild>
													<Button variant="ghost" size="sm" onClick={() => setSelectedRequest(request)}>
														<Icon icon="solar:eye-bold-duotone" className="h-4 w-4" />
													</Button>
												</DialogTrigger>
												<DialogContent className="max-w-2xl">
													<DialogHeader>
														<DialogTitle>{selectedRequest?.title}</DialogTitle>
														<DialogDescription>
															{selectedRequest?.id} — {selectedRequest?.projectName}
														</DialogDescription>
													</DialogHeader>
													{selectedRequest && (
														<div className="space-y-4">
															<div className="grid grid-cols-2 gap-4">
																<div>
																	<h4 className="font-medium mb-2">Requested Amount</h4>
																	<p className="text-lg font-semibold">
																		{formatCurrency(selectedRequest.requestedAmount)}
																	</p>
																</div>
																<div>
																	<h4 className="font-medium mb-2">Approved Amount</h4>
																	<p className="text-lg font-semibold text-green-600">
																		{selectedRequest.approvedAmount > 0
																			? formatCurrency(selectedRequest.approvedAmount)
																			: "Not approved"}
																	</p>
																</div>
															</div>
															<div>
																<h4 className="font-medium mb-2">Purpose</h4>
																<p className="text-sm text-muted-foreground">{selectedRequest.purpose}</p>
															</div>
															<div>
																<h4 className="font-medium mb-2">Justification</h4>
																<p className="text-sm text-muted-foreground">{selectedRequest.justification}</p>
															</div>
															<div className="grid grid-cols-2 gap-4">
																<div>
																	<h4 className="font-medium mb-2">Status</h4>
																	<Badge variant={statusColors[selectedRequest.status]}>
																		{getStatusLabel(selectedRequest.status)}
																	</Badge>
																</div>
																<div>
																	<h4 className="font-medium mb-2">Priority</h4>
																	<Badge variant={priorityColors[selectedRequest.priority]}>
																		{getPriorityLabel(selectedRequest.priority)}
																	</Badge>
																</div>
															</div>
															{selectedRequest.approvedByName && (
																<div>
																	<h4 className="font-medium mb-2">Approved By</h4>
																	<p className="text-sm text-muted-foreground">{selectedRequest.approvedByName}</p>
																</div>
															)}
															{selectedRequest.rejectionReason && (
																<div>
																	<h4 className="font-medium mb-2 text-red-600">Rejection Reason</h4>
																	<p className="text-sm text-muted-foreground">{selectedRequest.rejectionReason}</p>
																</div>
															)}
														</div>
													)}
												</DialogContent>
											</Dialog>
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
