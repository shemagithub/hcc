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
import supplierInvoiceService, { type SupplierInvoice } from "@/api/services/supplierInvoiceService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import projectService from "@/api/services/projectService";

export default function SuppliersPage() {
	const navigate = useNavigate();
	const [invoices, setInvoices] = useState<SupplierInvoice[]>([]);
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
		supplierName: "",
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
			if (filters.supplierName) params.supplierName = filters.supplierName;
			if (filters.projectId) params.projectId = parseInt(filters.projectId);
			if (filters.status) params.status = filters.status;
			if (filters.category) params.category = filters.category;
			if (filters.search) params.search = filters.search;

			const response = await supplierInvoiceService.getSupplierInvoices(params);
			setInvoices(response?.data || []);
			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading supplier invoices:", error);
			toast.error(error.message || "Failed to load supplier invoices");
			setInvoices([]);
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
			case "pending":
				return "warning";
			case "rejected":
				return "destructive";
			default:
				return "default";
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Supplier Invoices</h1>
					<Text className="text-gray-600 mt-1">Manage supplier invoices and payments</Text>
				</div>
				<Button onClick={() => navigate("/finance/stakeholders/suppliers/record")}>
					<Icon icon="solar:document-add-bold-duotone" size={18} className="mr-2" />
					Record Invoice
				</Button>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
						<Icon icon="solar:document-text-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<Text variant="body2" className="text-gray-600">
							All invoices
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Amount</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{formatCurrency(stats.totalAmount)}</div>
						<Text variant="body2" className="text-red-600">
							Total invoices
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
							placeholder="Search invoices..."
							value={filters.search}
							onChange={(e) => setFilters({ ...filters, search: e.target.value })}
						/>
						<Input
							placeholder="Supplier name..."
							value={filters.supplierName}
							onChange={(e) => setFilters({ ...filters, supplierName: e.target.value })}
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
								<SelectItem value="pending">Pending</SelectItem>
								<SelectItem value="approved">Approved</SelectItem>
								<SelectItem value="paid">Paid</SelectItem>
								<SelectItem value="overdue">Overdue</SelectItem>
								<SelectItem value="rejected">Rejected</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Invoices List */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:document-text-bold-duotone" size={20} />
						Supplier Invoices
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="text-center py-8">
							<Text>Loading invoices...</Text>
						</div>
					) : invoices.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-gray-500">No supplier invoices found</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Invoice ID</TableHead>
									<TableHead>Supplier</TableHead>
									<TableHead>Invoice #</TableHead>
									<TableHead>Received Date</TableHead>
									<TableHead>Due Date</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{invoices.map((invoice) => (
									<TableRow key={invoice.id}>
										<TableCell className="font-medium">{invoice.invoiceId}</TableCell>
										<TableCell className="font-medium">{invoice.supplierName}</TableCell>
										<TableCell>{invoice.invoiceNumber}</TableCell>
										<TableCell>{new Date(invoice.receivedDate).toLocaleDateString()}</TableCell>
										<TableCell>{new Date(invoice.dueDate).toLocaleDateString()}</TableCell>
										<TableCell className="font-semibold">{formatCurrency(invoice.totalAmount)}</TableCell>
										<TableCell>
											<Badge variant={getStatusColor(invoice.status) as any}>{invoice.status}</Badge>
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
