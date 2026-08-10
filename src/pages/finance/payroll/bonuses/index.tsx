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
import bonusService, { type Bonus } from "@/api/services/bonusService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import staffService from "@/api/services/staffService";

export default function BonusesPage() {
	const navigate = useNavigate();
	const [bonuses, setBonuses] = useState<Bonus[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		total: 0,
		totalPaid: 0,
		totalPending: 0,
		totalAmount: 0,
		byType: {} as Record<string, { count: number; amount: number }>,
	});
	const [staff, setStaff] = useState<any[]>([]);
	const [filters, setFilters] = useState({
		staffId: "",
		bonusType: "",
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
			if (filters.bonusType) params.bonusType = filters.bonusType;
			if (filters.status) params.status = filters.status;
			if (filters.search) params.search = filters.search;

			const response = await bonusService.getBonuses(params);
			setBonuses(response?.data || []);
			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading bonuses:", error);
			toast.error(error.message || "Failed to load bonuses");
			setBonuses([]);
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
			case "performance":
				return "success";
			case "holiday":
				return "info";
			case "project":
				return "default";
			case "retention":
				return "warning";
			default:
				return "secondary";
		}
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "success";
			case "approved":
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
					<h1 className="text-3xl font-bold text-gray-900">Staff Bonuses</h1>
					<Text className="text-gray-600 mt-1">Manage performance bonuses and incentives</Text>
				</div>
				<Button onClick={() => navigate("/finance/payroll/bonuses/add")}>
					<Icon icon="solar:add-circle-bold-duotone" size={18} className="mr-2" />
					Add Bonus
				</Button>
			</div>

			{/* Stats */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Bonuses</CardTitle>
						<Icon icon="solar:gift-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{formatCurrency(stats.totalAmount)}</div>
						<Text variant="body2" className="text-green-600">
							This month
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Performance</CardTitle>
						<Icon icon="solar:star-bold-duotone" size={20} className="text-yellow-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-yellow-600">
							{formatCurrency(stats.byType?.performance?.amount || 0)}
						</div>
						<Text variant="body2" className="text-yellow-600">
							Performance bonuses
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Holiday</CardTitle>
						<Icon icon="solar:calendar-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{formatCurrency(stats.byType?.holiday?.amount || 0)}</div>
						<Text variant="body2" className="text-blue-600">
							Holiday bonuses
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
							placeholder="Search bonuses..."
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
							value={filters.bonusType || "all"}
							onValueChange={(value) => setFilters({ ...filters, bonusType: value === "all" ? "" : value })}
						>
							<SelectTrigger>
								<SelectValue placeholder="All Types" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Types</SelectItem>
								<SelectItem value="performance">Performance</SelectItem>
								<SelectItem value="holiday">Holiday</SelectItem>
								<SelectItem value="project">Project</SelectItem>
								<SelectItem value="retention">Retention</SelectItem>
								<SelectItem value="referral">Referral</SelectItem>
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
								<SelectItem value="pending">Pending</SelectItem>
								<SelectItem value="approved">Approved</SelectItem>
								<SelectItem value="paid">Paid</SelectItem>
								<SelectItem value="cancelled">Cancelled</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Bonuses List */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:gift-bold-duotone" size={20} />
						Recent Bonuses
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="text-center py-8">
							<Text>Loading bonuses...</Text>
						</div>
					) : bonuses.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-gray-500">No bonuses found</Text>
						</div>
					) : (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Bonus ID</TableHead>
									<TableHead>Staff Member</TableHead>
									<TableHead>Type</TableHead>
									<TableHead>Amount</TableHead>
									<TableHead>Payment Date</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{bonuses.map((bonus) => (
									<TableRow key={bonus.id}>
										<TableCell className="font-medium">{bonus.bonusId}</TableCell>
										<TableCell>
											{bonus.staffFirstName} {bonus.staffLastName}
										</TableCell>
										<TableCell>
											<Badge variant={getTypeColor(bonus.bonusType) as any}>{bonus.bonusType}</Badge>
										</TableCell>
										<TableCell className="font-semibold text-green-600">{formatCurrency(bonus.amount)}</TableCell>
										<TableCell>
											{bonus.paymentDate ? new Date(bonus.paymentDate).toLocaleDateString() : "N/A"}
										</TableCell>
										<TableCell>
											<Badge variant={getStatusColor(bonus.status) as any}>{bonus.status}</Badge>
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
