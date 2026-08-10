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
import salaryPaymentService, { type SalaryPayment } from "@/api/services/salaryPaymentService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import staffService from "@/api/services/staffService";

export default function SalariesPage() {
	const navigate = useNavigate();
	const [payments, setPayments] = useState<SalaryPayment[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		total: 0,
		totalPaid: 0,
		totalPending: 0,
		totalNetSalary: 0,
		totalBaseSalary: 0,
		totalBonuses: 0,
		totalDeductions: 0,
		totalTaxes: 0,
	});
	const [staff, setStaff] = useState<any[]>([]);
	const [filters, setFilters] = useState({
		staffId: "",
		paymentPeriod: "",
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
			if (filters.paymentPeriod) params.paymentPeriod = filters.paymentPeriod;
			if (filters.status) params.status = filters.status;
			if (filters.search) params.search = filters.search;

			const response = await salaryPaymentService.getSalaryPayments(params);
			setPayments(response?.data || []);
			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading salary payments:", error);
			toast.error(error.message || "Failed to load salary payments");
			setPayments([]);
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

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "success";
			case "processing":
				return "info";
			case "pending":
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
					<h1 className="text-3xl font-bold text-gray-900">Staff Salaries</h1>
					<Text className="text-gray-600 mt-1">Manage staff salary payments and adjustments</Text>
				</div>
				<Button onClick={() => navigate("/finance/payroll/salaries/process")}>
					<Icon icon="solar:wallet-money-bold-duotone" size={18} className="mr-2" />
					Process Salaries
				</Button>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Staff</CardTitle>
						<Icon icon="solar:users-group-rounded-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<Text variant="body2" className="text-gray-600">
							Payments processed
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Monthly Payroll</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalNetSalary)}</div>
						<Text variant="body2" className="text-green-600">
							Net salaries
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Base Salary</CardTitle>
						<Icon icon="solar:chart-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{formatCurrency(stats.totalBaseSalary)}</div>
						<Text variant="body2" className="text-purple-600">
							Total base
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Pending</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{formatCurrency(stats.totalPending)}</div>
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
							placeholder="Search staff..."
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
						<Input
							placeholder="Payment Period (e.g., 2024-01)"
							value={filters.paymentPeriod}
							onChange={(e) => setFilters({ ...filters, paymentPeriod: e.target.value })}
						/>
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
								<SelectItem value="processing">Processing</SelectItem>
								<SelectItem value="paid">Paid</SelectItem>
								<SelectItem value="cancelled">Cancelled</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Salary List */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:users-group-rounded-bold-duotone" size={20} />
						Staff Salaries
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="text-center py-8">
							<Text>Loading salaries...</Text>
						</div>
					) : payments.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-gray-500">No salary payments found</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Payment ID</TableHead>
									<TableHead>Staff Member</TableHead>
									<TableHead>Period</TableHead>
									<TableHead>Base Salary</TableHead>
									<TableHead>Bonuses</TableHead>
									<TableHead>Deductions</TableHead>
									<TableHead>Taxes</TableHead>
									<TableHead>Net Salary</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{payments.map((payment) => (
									<TableRow key={payment.id}>
										<TableCell className="font-medium">{payment.paymentId}</TableCell>
										<TableCell>
											<div>
												<Text className="font-medium">
													{payment.staffFirstName} {payment.staffLastName}
												</Text>
												{payment.staffEmail && (
													<Text variant="body2" className="text-gray-500">
														{payment.staffEmail}
													</Text>
												)}
											</div>
										</TableCell>
										<TableCell>{payment.paymentPeriod}</TableCell>
										<TableCell>{formatCurrency(payment.baseSalary)}</TableCell>
										<TableCell className="text-green-600">{formatCurrency(payment.bonuses || 0)}</TableCell>
										<TableCell className="text-red-600">{formatCurrency(payment.deductions || 0)}</TableCell>
										<TableCell className="text-red-600">{formatCurrency(payment.taxes || 0)}</TableCell>
										<TableCell className="font-semibold text-green-600">{formatCurrency(payment.netSalary)}</TableCell>
										<TableCell>
											<Badge variant={getStatusColor(payment.status) as any}>{payment.status}</Badge>
										</TableCell>
										<TableCell>
											<Button variant="outline" size="sm">
												<Icon icon="solar:eye-bold-duotone" size={16} />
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
