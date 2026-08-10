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
import clientBillingService, { type ClientBilling } from "@/api/services/clientBillingService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import clientService from "@/api/services/clientService";
import projectService from "@/api/services/projectService";

export default function ClientsPage() {
	const navigate = useNavigate();
	const [billings, setBillings] = useState<ClientBilling[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		total: 0,
		totalPaid: 0,
		totalOverdue: 0,
		totalPending: 0,
		totalAmount: 0,
	});
	const [clients, setClients] = useState<any[]>([]);
	const [projects, setProjects] = useState<any[]>([]);
	const [filters, setFilters] = useState({
		clientId: "",
		projectId: "",
		status: "",
		search: "",
	});

	useEffect(() => {
		loadData();
		loadClients();
		loadProjects();
	}, [filters]);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const params: any = {
				page: 1,
				limit: 100,
			};
			if (filters.clientId) params.clientId = parseInt(filters.clientId);
			if (filters.projectId) params.projectId = parseInt(filters.projectId);
			if (filters.status) params.status = filters.status;
			if (filters.search) params.search = filters.search;

			const response = await clientBillingService.getClientBillings(params);
			setBillings(response?.data || []);
			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading client billings:", error);
			toast.error(error.message || "Failed to load client billings");
			setBillings([]);
		} finally {
			setIsLoading(false);
		}
	};

	const loadClients = async () => {
		try {
			const response = await clientService.getClients({ limit: 100 });
			if (response?.success && Array.isArray(response?.data)) {
				setClients(response.data);
			} else if (Array.isArray(response)) {
				setClients(response);
			} else {
				setClients([]);
			}
		} catch (error) {
			console.error("Error loading clients:", error);
			setClients([]);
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
			case "sent":
				return "warning";
			case "draft":
				return "secondary";
			default:
				return "default";
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Client Billing</h1>
					<Text className="text-gray-600 mt-1">Manage client billing records and payments</Text>
				</div>
				<Button onClick={() => navigate("/finance/stakeholders/clients/create")}>
					<Icon icon="solar:document-add-bold-duotone" size={18} className="mr-2" />
					Create Billing
				</Button>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Billings</CardTitle>
						<Icon icon="solar:document-text-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<Text variant="body2" className="text-gray-600">
							All time
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalAmount)}</div>
						<Text variant="body2" className="text-green-600">
							Total billed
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
							Received
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Outstanding</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">
							{formatCurrency(stats.totalPending + stats.totalOverdue)}
						</div>
						<Text variant="body2" className="text-orange-600">
							Pending payment
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Filters */}
			<Card>
				<CardContent className="pt-6">
					<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
						<Input
							placeholder="Search billings..."
							value={filters.search}
							onChange={(e) => setFilters({ ...filters, search: e.target.value })}
						/>
						<Select
							value={filters.clientId || "all"}
							onValueChange={(value) => setFilters({ ...filters, clientId: value === "all" ? "" : value })}
						>
							<SelectTrigger>
								<SelectValue placeholder="All Clients" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Clients</SelectItem>
								{Array.isArray(clients) &&
									clients
										.filter((client) => client.id || client.dbId)
										.map((client) => {
											const clientId = String(client.id || client.dbId);
											return (
												<SelectItem key={clientId} value={clientId}>
													{client.name} - {client.company}
												</SelectItem>
											);
										})}
							</SelectContent>
						</Select>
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
								<SelectItem value="draft">Draft</SelectItem>
								<SelectItem value="sent">Sent</SelectItem>
								<SelectItem value="paid">Paid</SelectItem>
								<SelectItem value="overdue">Overdue</SelectItem>
								<SelectItem value="cancelled">Cancelled</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Billings List */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:document-text-bold-duotone" size={20} />
						Client Billings
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="text-center py-8">
							<Text>Loading billings...</Text>
						</div>
					) : billings.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-gray-500">No client billings found</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Billing ID</TableHead>
									<TableHead>Client</TableHead>
									<TableHead>Project</TableHead>
									<TableHead>Billing Date</TableHead>
									<TableHead>Due Date</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{billings.map((billing) => (
									<TableRow key={billing.id}>
										<TableCell className="font-medium">{billing.billingId}</TableCell>
										<TableCell>
											<div>
												<Text className="font-medium">{billing.clientName || billing.clientCompany}</Text>
												{billing.clientEmail && (
													<Text variant="body2" className="text-gray-500">
														{billing.clientEmail}
													</Text>
												)}
											</div>
										</TableCell>
										<TableCell>{billing.projectName || "N/A"}</TableCell>
										<TableCell>{new Date(billing.billingDate).toLocaleDateString()}</TableCell>
										<TableCell>{new Date(billing.dueDate).toLocaleDateString()}</TableCell>
										<TableCell className="font-semibold">{formatCurrency(billing.amount)}</TableCell>
										<TableCell>
											<Badge variant={getStatusColor(billing.status) as any}>{billing.status}</Badge>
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
