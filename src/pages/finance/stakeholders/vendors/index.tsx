import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import vendorPaymentService, { type VendorPayment } from "@/api/services/vendorPaymentService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import projectService from "@/api/services/projectService";

export default function VendorsPage() {
	const navigate = useNavigate();
	const [payments, setPayments] = useState<VendorPayment[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		total: 0,
		totalPaid: 0,
		totalOverdue: 0,
		totalPending: 0,
		totalAmount: 0,
	});
	const [projects, setProjects] = useState<any[]>([]);
	const [filters, setFilters] = useState({
		vendorName: "",
		projectId: "",
		status: "",
		category: "",
		search: "",
	});

	useEffect(() => {
		loadData();
		loadProjects();
	}, [filters]);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const params: any = {
				page: 1,
				limit: 100,
			};
			if (filters.vendorName) params.vendorName = filters.vendorName;
			if (filters.projectId) params.projectId = parseInt(filters.projectId);
			if (filters.status) params.status = filters.status;
			if (filters.category) params.category = filters.category;
			if (filters.search) params.search = filters.search;

			const response = await vendorPaymentService.getVendorPayments(params);
			setPayments(response?.data || []);
			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading vendor payments:", error);
			toast.error(error.message || "Failed to load vendor payments");
			setPayments([]);
		} finally {
			setIsLoading(false);
		}
	};

	const loadProjects = async () => {
		try {
			const response = await projectService.getProjects({ limit: 100 });
			if (response?.success && Array.isArray(response?.data)) {
				setProjects(response.data);
			} else if (Array.isArray(response)) {
				setProjects(response);
			} else {
				setProjects([]);
			}
		} catch (error) {
			console.error("Error loading projects:", error);
			setProjects([]);
		}
	};

	const { formatCurrency } = useCurrencyFormat();

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "success";
			case "overdue":
				return "destructive";
			case "approved":
				return "info";
			case "pending_approval":
				return "warning";
			default:
				return "default";
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Vendor Payments</h1>
					<Text className="text-gray-600 mt-1">Manage vendor payment records and approvals</Text>
				</div>
				<Button onClick={() => navigate("/finance/stakeholders/vendors/create")}>
					<Icon icon="solar:card-add-bold-duotone" size={18} className="mr-2" />
					Create Payment
				</Button>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Payments</CardTitle>
						<Icon icon="solar:card-2-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<Text variant="body2" className="text-gray-600">
							All payments
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Spent</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{formatCurrency(stats.totalAmount)}</div>
						<Text variant="body2" className="text-red-600">
							Total amount
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Paid</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalPaid)}</div>
						<Text variant="body2" className="text-green-600">
							Completed
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Pending</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">
							{formatCurrency(stats.totalPending + stats.totalOverdue)}
						</div>
						<Text variant="body2" className="text-orange-600">
							Awaiting payment
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Filters */}
			<Card>
				<CardContent className="pt-6">
					<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
						<Input
							placeholder="Search payments..."
							value={filters.search}
							onChange={(e) => setFilters({ ...filters, search: e.target.value })}
						/>
						<Input
							placeholder="Vendor name..."
							value={filters.vendorName}
							onChange={(e) => setFilters({ ...filters, vendorName: e.target.value })}
						/>
						<Select
							value={filters.projectId || "all"}
							onValueChange={(value) => setFilters({ ...filters, projectId: value === "all" ? "" : value })}
						>
							<SelectTrigger>
								<SelectValue placeholder="All Projects" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Projects</SelectItem>
								{Array.isArray(projects) &&
									projects
										.filter((project) => project.id != null && project.id !== "")
										.map((project) => (
											<SelectItem key={project.id} value={String(project.id)}>
												{project.name}
											</SelectItem>
										))}
							</SelectContent>
						</Select>
						<Select
							value={filters.status || "all"}
							onValueChange={(value) => setFilters({ ...filters, status: value === "all" ? "" : value })}
						>
							<SelectTrigger>
								<SelectValue placeholder="All Statuses" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Statuses</SelectItem>
								<SelectItem value="pending_approval">Pending Approval</SelectItem>
								<SelectItem value="approved">Approved</SelectItem>
								<SelectItem value="paid">Paid</SelectItem>
								<SelectItem value="overdue">Overdue</SelectItem>
								<SelectItem value="cancelled">Cancelled</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Payments List */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:card-2-bold-duotone" size={20} />
						Vendor Payments
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="text-center py-8">
							<Text>Loading payments...</Text>
						</div>
					) : payments.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-gray-500">No vendor payments found</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Payment ID</TableHead>
									<TableHead>Vendor</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Invoice #</TableHead>
									<TableHead>Due Date</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{payments.map((payment) => (
									<TableRow key={payment.id}>
										<TableCell className="font-medium">{payment.paymentId}</TableCell>
										<TableCell className="font-medium">{payment.vendorName}</TableCell>
										<TableCell>{payment.projectName || "N/A"}</TableCell>
										<TableCell>{payment.invoiceNumber || "N/A"}</TableCell>
										<TableCell>{new Date(payment.dueDate).toLocaleDateString()}</TableCell>
										<TableCell className="font-semibold">{formatCurrency(payment.amount)}</TableCell>
										<TableCell>
											<Badge variant={getStatusColor(payment.status) as any}>{payment.status.replace("_", " ")}</Badge>
										</TableCell>
										<TableCell>
											<div className="flex gap-2">
												<Button variant="outline" size="sm">
													<Icon icon="solar:eye-bold-duotone" size={16} />
												</Button>
												<Button variant="outline" size="sm">
													<Icon icon="solar:pen-bold-duotone" size={16} />
												</Button>
											</div>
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
