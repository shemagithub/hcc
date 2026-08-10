import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { Label } from "@/ui/label";
import { useParams, useNavigate, useLocation } from "react-router";
import { Separator } from "@/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { toast } from "sonner";
import workReportService, { type WorkReport } from "@/api/services/workReportService";
import { usePortalBasePath } from "@/hooks/use-portal-base-path";

export default function EmployeeWorkReportDetailPage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const { id } = useParams<{ id: string }>();
	const [report, setReport] = useState<WorkReport | null>(null);
	const [isLoading, setIsLoading] = useState(true);

	useEffect(() => {
		if (id) {
			loadReport();
		}
	}, [id]);

	const loadReport = async () => {
		try {
			setIsLoading(true);
			console.log("Loading work report with ID:", id);
			const response = await workReportService.getWorkReportById(id!);
			console.log("Work report response:", response);
			if (response && response.success && response.data) {
				setReport(response.data);
			} else {
				console.warn("Work report not found in response:", response);
				toast.error("Work report not found");
				// Don't navigate away immediately, let user see the error
				setTimeout(() => navigate(`${portalBase}/work-reports`), 2000);
			}
		} catch (error: any) {
			console.error("Error loading work report:", error);
			console.error("Error details:", {
				message: error.message,
				response: error.response,
				data: error.response?.data,
			});
			// Check if it's a 404 error
			if (error.response?.status === 404) {
				toast.error("Work report not found. It may have been deleted.");
			} else {
				toast.error(error.message || "Failed to load work report");
			}
			// Don't navigate away immediately, let user see the error
			setTimeout(() => navigate(`${portalBase}/work-reports`), 2000);
		} finally {
			setIsLoading(false);
		}
	};

	const getStatusLabel = (status: string) => {
		const statusMap: { [key: string]: string } = {
			approved: "Approved",
			submitted: "Submitted",
			reviewed: "Reviewed",
			draft: "Draft",
		};
		return statusMap[status] || status;
	};

	const getStatusVariant = (status: string) => {
		switch (status) {
			case "approved":
				return "success";
			case "submitted":
			case "reviewed":
				return "warning";
			case "draft":
				return "secondary";
			default:
				return "secondary";
		}
	};

	const getTypeLabel = (type: string) => {
		const typeMap: { [key: string]: string } = {
			daily: "Daily",
			weekly: "Weekly",
			monthly: "Monthly",
			milestone: "Milestone",
		};
		return typeMap[type] || type;
	};

	if (isLoading) {
		return (
			<div className="space-y-6">
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-bold">Work Report Details</h1>
						<Text className="text-gray-600 mt-1">Loading work report information...</Text>
					</div>
					<Button variant="outline" onClick={() => navigate(`${portalBase}/work-reports`)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Reports
					</Button>
				</div>
				<Card>
					<CardContent className="py-12">
						<div className="text-center">
							<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-4" />
							<Text className="text-muted-foreground">Loading work report details...</Text>
						</div>
					</CardContent>
				</Card>
			</div>
		);
	}

	if (!report) {
		return (
			<div className="space-y-6">
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-bold">Work Report Details</h1>
						<Text className="text-gray-600 mt-1">Work report not found</Text>
					</div>
					<Button variant="outline" onClick={() => navigate(`${portalBase}/work-reports`)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Reports
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold">Work Report: {report.reportId || report.id}</h1>
					<Text className="text-gray-600 mt-1">Report ID: {report.reportId || report.id}</Text>
				</div>
				<Button variant="outline" onClick={() => navigate(`${portalBase}/work-reports`)}>
					<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
					Back to Reports
				</Button>
			</div>

			{/* Report Overview Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Status</CardTitle>
					</CardHeader>
					<CardContent>
						<Badge variant={getStatusVariant(report.status)} className="text-sm">
							{getStatusLabel(report.status)}
						</Badge>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Type</CardTitle>
					</CardHeader>
					<CardContent>
						<Badge variant="secondary" className="text-sm">
							{getTypeLabel(report.type)}
						</Badge>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Date</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-sm font-medium">
							{report.date ? new Date(report.date).toLocaleDateString() : "Not set"}
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="pb-2">
						<CardTitle className="text-sm font-medium">Report Date</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="text-sm font-medium">
							{report.reportDate ? new Date(report.reportDate).toLocaleDateString() : "Not set"}
						</div>
					</CardContent>
				</Card>
			</div>

			{/* Main Content */}
			<Tabs defaultValue="details" className="w-full">
				<TabsList>
					<TabsTrigger value="details">Details</TabsTrigger>
					<TabsTrigger value="activities">Activities</TabsTrigger>
					<TabsTrigger value="submission">Submission Info</TabsTrigger>
				</TabsList>

				{/* Details Tab */}
				<TabsContent value="details" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Report Information</CardTitle>
							<CardDescription>Complete report details</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Project</Label>
									<div className="mt-1">
										<Text className="font-medium">{report.projectName || "Not specified"}</Text>
									</div>
								</div>
								<div>
									<Label className="text-sm font-medium text-muted-foreground">Reviewed By</Label>
									<div className="mt-1">
										<Text className="font-medium">{report.reviewedByName || "Not reviewed"}</Text>
									</div>
								</div>
							</div>

							<Separator />

							<div>
								<Label className="text-sm font-medium text-muted-foreground">Progress Summary</Label>
								<div className="mt-2 p-4 bg-muted rounded-lg">
									<Text>{report.progressSummary || "No summary provided"}</Text>
								</div>
							</div>

							{report.challenges && (
								<>
									<Separator />
									<div>
										<Label className="text-sm font-medium text-muted-foreground">Challenges & Risks</Label>
										<div className="mt-2 p-4 bg-muted rounded-lg">
											<Text>{report.challenges}</Text>
										</div>
									</div>
								</>
							)}

							{report.recommendations && (
								<>
									<Separator />
									<div>
										<Label className="text-sm font-medium text-muted-foreground">Recommendations</Label>
										<div className="mt-2 p-4 bg-muted rounded-lg">
											<Text>{report.recommendations}</Text>
										</div>
									</div>
								</>
							)}

							{report.nextSteps && (
								<>
									<Separator />
									<div>
										<Label className="text-sm font-medium text-muted-foreground">Next Steps</Label>
										<div className="mt-2 p-4 bg-muted rounded-lg">
											<Text>{report.nextSteps}</Text>
										</div>
									</div>
								</>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				{/* Activities Tab */}
				<TabsContent value="activities" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Tasks</CardTitle>
							<CardDescription>Tasks completed and in progress during this reporting period</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							{report.tasksCompleted && report.tasksCompleted.length > 0 && (
								<div>
									<Label className="text-sm font-medium mb-3 block">Completed Tasks</Label>
									<div className="space-y-2">
										{report.tasksCompleted.map((taskId, index) => (
											<div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
												<div className="flex-shrink-0 w-6 h-6 rounded-full bg-green-100 flex items-center justify-center mt-0.5">
													<Icon icon="solar:check-circle-bold-duotone" className="h-4 w-4 text-green-600" />
												</div>
												<Text className="flex-1">{taskId}</Text>
												<Badge variant="success" className="text-xs">
													Completed
												</Badge>
											</div>
										))}
									</div>
								</div>
							)}

							{report.tasksInProgress && report.tasksInProgress.length > 0 && (
								<div>
									<Label className="text-sm font-medium mb-3 block">In Progress Tasks</Label>
									<div className="space-y-2">
										{report.tasksInProgress.map((taskId, index) => (
											<div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
												<div className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center mt-0.5">
													<Icon icon="solar:clock-circle-bold-duotone" className="h-4 w-4 text-blue-600" />
												</div>
												<Text className="flex-1">{taskId}</Text>
												<Badge variant="default" className="text-xs">
													In Progress
												</Badge>
											</div>
										))}
									</div>
								</div>
							)}

							{(!report.tasksCompleted || report.tasksCompleted.length === 0) &&
								(!report.tasksInProgress || report.tasksInProgress.length === 0) && (
									<div className="text-center py-8 text-muted-foreground">
										<Icon icon="solar:list-check-bold-duotone" size={48} className="mx-auto mb-2 opacity-50" />
										<Text>No tasks recorded</Text>
									</div>
								)}
						</CardContent>
					</Card>
				</TabsContent>

				{/* Submission Info Tab */}
				<TabsContent value="submission" className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Submission Information</CardTitle>
							<CardDescription>Report submission and approval details</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							<div className="space-y-4">
								<div className="flex items-start gap-4">
									<div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
										<Icon icon="solar:calendar-mark-bold-duotone" className="h-5 w-5 text-blue-600" />
									</div>
									<div className="flex-1">
										<Text className="font-medium">Submission Date</Text>
										<Text className="text-sm text-muted-foreground">
											{report.date
												? new Date(report.date).toLocaleDateString("en-US", {
														weekday: "long",
														year: "numeric",
														month: "long",
														day: "numeric",
													})
												: "Not set"}
										</Text>
									</div>
								</div>

								{report.reviewDate && (
									<div className="flex items-start gap-4">
										<div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
											<Icon icon="solar:calendar-check-bold-duotone" className="h-5 w-5 text-green-600" />
										</div>
										<div className="flex-1">
											<Text className="font-medium">Review Date</Text>
											<Text className="text-sm text-muted-foreground">
												{new Date(report.reviewDate).toLocaleDateString("en-US", {
													weekday: "long",
													year: "numeric",
													month: "long",
													day: "numeric",
												})}
											</Text>
										</div>
									</div>
								)}

								<div className="flex items-start gap-4">
									<div className="flex-shrink-0 w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
										<Icon icon="solar:shield-check-bold-duotone" className="h-5 w-5 text-purple-600" />
									</div>
									<div className="flex-1">
										<Text className="font-medium">Status</Text>
										<div className="mt-1">
											<Badge variant={getStatusVariant(report.status)}>{getStatusLabel(report.status)}</Badge>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
