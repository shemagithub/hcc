import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { toast } from "sonner";
import workReportService, { type WorkReport } from "@/api/services/workReportService";
import { useStaffInfo } from "@/store/staffStore";
import { usePortalBasePath } from "@/hooks/use-portal-base-path";

export default function WorkReportsPage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const staff = useStaffInfo();
	const [searchTerm, setSearchTerm] = useState("");
	const [typeFilter, setTypeFilter] = useState("all");
	const [reports, setReports] = useState<WorkReport[]>([]);
	const [isLoading, setIsLoading] = useState(false);

	useEffect(() => {
		loadReports();
	}, []);

	const loadReports = async () => {
		try {
			setIsLoading(true);
			const params: any = {
				limit: 1000,
			};
			const response = await workReportService.getWorkReports(params);
			if (response.success && response.data) {
				setReports(Array.isArray(response.data) ? response.data : []);
			} else {
				setReports([]);
			}
		} catch (error: any) {
			console.error("Error loading work reports:", error);
			toast.error(error.message || "Failed to load work reports");
			setReports([]);
		} finally {
			setIsLoading(false);
		}
	};

	const filteredReports = reports.filter((report) => {
		const matchesSearch =
			!searchTerm ||
			report.progressSummary?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			report.projectName?.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesType = typeFilter === "all" || report.reportType === typeFilter;
		return matchesSearch && matchesType;
	});

	const getTypeLabel = (type: string) => {
		const typeMap: { [key: string]: string } = {
			daily: "Daily",
			weekly: "Weekly",
			monthly: "Monthly",
			milestone: "Milestone",
		};
		return typeMap[type] || type;
	};

	const getStatusLabel = (status: string) => {
		const statusMap: { [key: string]: string } = {
			draft: "Draft",
			submitted: "Submitted",
			reviewed: "Reviewed",
			approved: "Approved",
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

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Work Reports</h1>
					<Text className="text-gray-600 mt-1">Submit and manage your work reports</Text>
				</div>
				<div className="flex items-center gap-3">
					<Button
						variant="outline"
						onClick={() => {
							const staffId = staff?.id || staff?.dbId;
							if (staffId) {
								window.open(`/team-skills/employees/${staffId}`, "_blank");
							}
						}}
					>
						<Icon icon="solar:diagram-bold-duotone" size={16} className="mr-2" />
						View in Team Skills
					</Button>
					<Button onClick={() => navigate(`${portalBase}/dashboard`)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Dashboard
					</Button>
					<Button onClick={() => navigate(`${portalBase}/work-reports/create`)}>
						<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
						Create Report
					</Button>
				</div>
			</div>

			{/* Filters */}
			<Card>
				<CardContent className="pt-6">
					<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
						<Input placeholder="Search reports..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
						<Select value={typeFilter} onValueChange={setTypeFilter}>
							<SelectTrigger>
								<SelectValue placeholder="Filter by type" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Types</SelectItem>
								<SelectItem value="daily">Daily</SelectItem>
								<SelectItem value="weekly">Weekly</SelectItem>
								<SelectItem value="milestone">Milestone</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Reports Table */}
			<Card>
				<CardHeader>
					<CardTitle>My Work Reports ({filteredReports.length})</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="text-center py-8">
							<Icon icon="solar:loading-bold-duotone" className="h-6 w-6 animate-spin mx-auto mb-2" />
							<Text className="text-muted-foreground">Loading work reports...</Text>
						</div>
					) : filteredReports.length === 0 ? (
						<div className="text-center py-8 text-muted-foreground">
							<Icon icon="solar:document-text-bold-duotone" size={48} className="mx-auto mb-2 opacity-50" />
							<p>No reports found. Create your first report!</p>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Report ID</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Date</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Reviewed By</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{filteredReports.map((report) => (
									<TableRow key={report.id || report.dbId}>
										<TableCell className="font-medium">{report.reportId || report.id}</TableCell>
										<TableCell>
											<Badge variant="secondary">{getTypeLabel(report.reportType)}</Badge>
										</TableCell>
										<TableCell>{report.projectName || "No project"}</TableCell>
										<TableCell>
											{report.reportDate ? new Date(report.reportDate).toLocaleDateString() : "N/A"}
										</TableCell>
										<TableCell>
											<Badge variant={getStatusVariant(report.status)}>{getStatusLabel(report.status)}</Badge>
										</TableCell>
										<TableCell>{report.reviewedByName || "Not reviewed"}</TableCell>
										<TableCell>
											<Button
												variant="ghost"
												size="sm"
												onClick={() => {
													// Prioritize dbId (numeric ID) for navigation
													const reportIdToUse = report.dbId || report.reportId || report.id;
													if (reportIdToUse) {
														navigate(`${portalBase}/work-reports/${reportIdToUse}`);
													}
												}}
											>
												<Icon icon="solar:eye-bold-duotone" className="h-4 w-4 mr-1" />
												View Details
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
