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
import deductionService, { type Deduction } from "@/api/services/deductionService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import staffService from "@/api/services/staffService";

export default function DeductionsPage() {
	const navigate = useNavigate();
	const [deductions, setDeductions] = useState<Deduction[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		total: 0,
		totalActive: 0,
		totalAmount: 0,
		byType: {} as Record<string, { count: number; amount: number }>,
	});
	const [staff, setStaff] = useState<any[]>([]);
	const [filters, setFilters] = useState({
		staffId: "",
		deductionType: "",
		status: "",
		search: "",
	});

	useEffect(() => {
		loadData();
		loadStaff();
	}, [filters]);

	const loadData = async () => {
		try {
			setIsLoading(true);
			const params: any = {
				page: 1,
				limit: 100,
			};
			if (filters.staffId) params.staffId = parseInt(filters.staffId);
			if (filters.deductionType) params.deductionType = filters.deductionType;
			if (filters.status) params.status = filters.status;
			if (filters.search) params.search = filters.search;

			const response = await deductionService.getDeductions(params);
			setDeductions(response?.data || []);
			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading deductions:", error);
			toast.error(error.message || "Failed to load deductions");
			setDeductions([]);
		} finally {
			setIsLoading(false);
		}
	};

	const loadStaff = async () => {
		try {
			const response = await staffService.getStaffList({ limit: 100 });
			setStaff(response?.data || []);
		} catch (error) {
			console.error("Error loading staff:", error);
		}
	};

	const { formatCurrency } = useCurrencyFormat();

	const getTypeColor = (type: string) => {
		switch (type) {
			case "tax":
				return "destructive";
			case "social":
				return "info";
			case "benefit":
				return "success";
			case "retirement":
				return "default";
			default:
				return "secondary";
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "active":
				return "success";
			case "inactive":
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
					<h1 className="text-3xl font-bold text-gray-900">Payroll Deductions</h1>
					<Text className="text-gray-600 mt-1">Manage salary deductions and benefits</Text>
				</div>
				<Button onClick={() => navigate("/finance/payroll/deductions/add")}>
					<Icon icon="solar:minus-circle-bold-duotone" size={18} className="mr-2" />
					Add Deduction
				</Button>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Deductions</CardTitle>
						<Icon icon="solar:minus-circle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{formatCurrency(stats.totalAmount)}</div>
						<Text variant="body2" className="text-red-600">
							This month
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Tax Deductions</CardTitle>
						<Icon icon="solar:receipt-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{formatCurrency(stats.byType?.tax?.amount || 0)}</div>
						<Text variant="body2" className="text-blue-600">
							Income tax
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Benefits</CardTitle>
						<Icon icon="solar:heart-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">
							{formatCurrency(stats.byType?.benefit?.amount || 0)}
						</div>
						<Text variant="body2" className="text-green-600">
							Health insurance
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{stats.totalActive}</div>
						<Text variant="body2" className="text-purple-600">
							Active deductions
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Filters */}
			<Card>
				<CardContent className="pt-6">
					<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
						<Input
							placeholder="Search deductions..."
							value={filters.search}
							onChange={(e) => setFilters({ ...filters, search: e.target.value })}
						/>
						<Select
							value={filters.staffId || "all"}
							onValueChange={(value) => setFilters({ ...filters, staffId: value === "all" ? "" : value })}
						>
							<SelectTrigger>
								<SelectValue placeholder="All Staff" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Staff</SelectItem>
								{staff
									.filter((member) => member.id)
									.map((member) => (
										<SelectItem key={member.id} value={String(member.id)}>
											{member.firstName} {member.lastName}
										</SelectItem>
									))}
							</SelectContent>
						</Select>
						<Select
							value={filters.deductionType || "all"}
							onValueChange={(value) => setFilters({ ...filters, deductionType: value === "all" ? "" : value })}
						>
							<SelectTrigger>
								<SelectValue placeholder="All Types" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Types</SelectItem>
								<SelectItem value="tax">Tax</SelectItem>
								<SelectItem value="social">Social Security</SelectItem>
								<SelectItem value="benefit">Benefits</SelectItem>
								<SelectItem value="retirement">Retirement</SelectItem>
								<SelectItem value="other">Other</SelectItem>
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
								<SelectItem value="active">Active</SelectItem>
								<SelectItem value="inactive">Inactive</SelectItem>
								<SelectItem value="cancelled">Cancelled</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Deductions List */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:minus-circle-bold-duotone" size={20} />
						Current Deductions
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="text-center py-8">
							<Text>Loading deductions...</Text>
						</div>
					) : deductions.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-gray-500">No deductions found</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Deduction ID</TableHead>
									<TableHead>Staff Member</TableHead>
									<TableHead>Name</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Percentage</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{deductions.map((deduction) => (
									<TableRow key={deduction.id}>
										<TableCell className="font-medium">{deduction.deductionId}</TableCell>
										<TableCell>
											{deduction.staffFirstName} {deduction.staffLastName}
										</TableCell>
										<TableCell className="font-medium">{deduction.name}</TableCell>
										<TableCell>
											<Badge variant={getTypeColor(deduction.deductionType) as any}>{deduction.deductionType}</Badge>
										</TableCell>
										<TableCell className="font-semibold text-red-600">{formatCurrency(deduction.amount)}</TableCell>
										<TableCell>{deduction.percentage ? `${deduction.percentage}%` : "N/A"}</TableCell>
										<TableCell>
											<Badge variant={getStatusColor(deduction.status) as any}>{deduction.status}</Badge>
										</TableCell>
										<TableCell>
											<Button variant="outline" size="sm">
												<Icon icon="solar:pen-bold-duotone" size={16} />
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
