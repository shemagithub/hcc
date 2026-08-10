import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Badge } from "@/ui/badge";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { toast } from "sonner";
import contractService, { type Contract } from "@/api/services/contractService";
import { useContractBasePath } from "@/hooks/use-contract-base-path";

export default function ContractSchedulesPage() {
	const navigate = useNavigate();
	const basePath = useContractBasePath();
	const [contracts, setContracts] = useState<Contract[]>([]);
	const [isLoading, setIsLoading] = useState(false);

	useEffect(() => {
		void loadContracts();
	}, []);

	const loadContracts = async () => {
		try {
			setIsLoading(true);
			const data = await contractService.getContracts();
			setContracts(data);
		} catch (error: any) {
			console.error("Error loading contract schedules:", error);
			toast.error(error.message || "Failed to load contract schedules");
			setContracts([]);
		} finally {
			setIsLoading(false);
		}
	};

	const overview = useMemo(() => {
		const totalValue = contracts.reduce((sum, c) => sum + (c.totalValue || 0), 0);
		// Simple example values; can be replaced with real schedule data later
		const dueThisMonth = totalValue * 0.1;
		const overdue = totalValue * 0.03;

		return {
			activeContracts: contracts.length,
			totalValue,
			dueThisMonth,
			overdue,
		};
	}, [contracts]);

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Contract Schedules</h1>
					<Text className="text-gray-600 mt-1">View contract payment schedules and timelines</Text>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" onClick={() => navigate(basePath)}>
						<Icon icon="solar:arrow-left-bold-duotone" size={18} className="mr-2" />
						Back to Contracts
					</Button>
					<Button>
						<Icon icon="solar:calendar-add-bold-duotone" size={18} className="mr-2" />
						Create Schedule
					</Button>
				</div>
			</div>

			{/* Schedule Overview */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active Contracts</CardTitle>
						<Icon icon="solar:document-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{isLoading ? "..." : overview.activeContracts}</div>
						<Text variant="body2" className="text-green-600">
							With payment schedules
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Value</CardTitle>
						<Icon icon="solar:wallet-money-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">
							{isLoading ? "..." : `$${overview.totalValue.toLocaleString()}`}
						</div>
						<Text variant="body2" className="text-green-600">
							Scheduled payments
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Due This Month</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">
							{isLoading ? "..." : `$${overview.dueThisMonth.toFixed(0)}`}
						</div>
						<Text variant="body2" className="text-orange-600">
							Estimated payments due
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Overdue</CardTitle>
						<Icon icon="solar:exclamation-circle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">
							{isLoading ? "..." : `$${overview.overdue.toFixed(0)}`}
						</div>
						<Text variant="body2" className="text-red-600">
							Estimated overdue
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Payment Schedules */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:calendar-bold-duotone" size={20} />
						Payment Schedules
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoading ? (
						<div className="flex items-center justify-center py-8">
							<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
							<Text className="ml-3">Loading payment schedules...</Text>
						</div>
					) : contracts.length === 0 ? (
						<div className="flex items-center justify-center py-8">
							<Text className="text-muted-foreground">No contracts found</Text>
						</div>
					) : (
						<div className="space-y-4">
							{contracts.map((contract) => {
								const value = contract.totalValue || 0;
								const monthlyPayment = value / 12;
								const end = new Date(contract.endDate).getTime();
								const now = Date.now();
								const daysLeft = Math.round((end - now) / (1000 * 60 * 60 * 24));
								const isOverdue = daysLeft < 0;
								const isDueSoon = daysLeft <= 7 && daysLeft >= 0;

								return (
									<div
										key={contract.id || contract.contractId}
										className="flex items-center justify-between p-4 border rounded-lg"
									>
										<div className="flex items-center gap-4">
											<div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
												<Icon icon="solar:calendar-bold-duotone" size={20} className="text-blue-600" />
											</div>
											<div>
												<Text className="font-semibold">{contract.title || contract.contractId}</Text>
												<Text variant="body2" className="text-gray-500">
													Client: {contract.clientName}
												</Text>
												<Text variant="body2" className="text-gray-500">
													Value: ${value.toLocaleString()} • Monthly: {monthlyPayment.toFixed(0)}
												</Text>
											</div>
										</div>
										<div className="flex items-center gap-4">
											<div className="text-right">
												<Text
													className={`font-semibold ${
														isOverdue ? "text-red-600" : isDueSoon ? "text-orange-600" : "text-gray-900"
													}`}
												>
													{isOverdue ? `${Math.abs(daysLeft)} days overdue` : `${daysLeft} days left`}
												</Text>
												<Text variant="body2" className="text-gray-500">
													Next payment: {monthlyPayment.toFixed(0)}
												</Text>
											</div>
											<Badge variant={isOverdue ? "destructive" : isDueSoon ? "secondary" : "default"}>
												{isOverdue ? "Overdue" : isDueSoon ? "Due Soon" : "On Track"}
											</Badge>
											<Button
												variant="outline"
												size="sm"
												onClick={() => contract.id && navigate(`${basePath}/${contract.id}`)}
											>
												<Icon icon="solar:eye-bold-duotone" size={16} />
											</Button>
										</div>
									</div>
								);
							})}
						</div>
					)}
				</CardContent>
			</Card>

			{/* Upcoming Payments */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:clock-circle-bold-duotone" size={20} />
						Upcoming Payments
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="space-y-4">
						{[
							{ date: "2024-05-15", contract: "Contract #001", client: "ABC Corp", amount: 15000, status: "due" },
							{ date: "2024-05-20", contract: "Contract #002", client: "XYZ Ltd", amount: 12000, status: "due" },
							{ date: "2024-05-25", contract: "Contract #003", client: "Tech Solutions", amount: 8500, status: "due" },
							{
								date: "2024-06-01",
								contract: "Contract #004",
								client: "Global Inc",
								amount: 20000,
								status: "upcoming",
							},
							{
								date: "2024-06-05",
								contract: "Contract #005",
								client: "Innovation Co",
								amount: 11200,
								status: "upcoming",
							},
						].map((payment, index) => (
							<div key={index} className="flex items-center justify-between p-4 border rounded-lg">
								<div className="flex items-center gap-4">
									<div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
										<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-orange-600" />
									</div>
									<div>
										<Text className="font-semibold">{payment.contract}</Text>
										<Text variant="body2" className="text-gray-500">
											{payment.client}
										</Text>
										<Text variant="body2" className="text-gray-500">
											Due: {new Date(payment.date).toLocaleDateString()}
										</Text>
									</div>
								</div>
								<div className="flex items-center gap-4">
									<div className="text-right">
										<Text className="font-semibold">${payment.amount.toLocaleString()}</Text>
										<Text variant="body2" className="text-gray-500">
											Payment amount
										</Text>
									</div>
									<Badge variant={payment.status === "due" ? "secondary" : "default"}>
										{payment.status === "due" ? "Due" : "Upcoming"}
									</Badge>
									<Button variant="outline" size="sm">
										<Icon icon="solar:check-circle-bold-duotone" size={16} />
									</Button>
								</div>
							</div>
						))}
					</div>
				</CardContent>
			</Card>

			{/* Payment Timeline */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:chart-square-bold-duotone" size={20} />
						Payment Timeline
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="space-y-4">
						{[
							{ month: "May 2024", scheduled: 45200, received: 38000, pending: 7200 },
							{ month: "June 2024", scheduled: 48500, received: 0, pending: 48500 },
							{ month: "July 2024", scheduled: 42000, received: 0, pending: 42000 },
							{ month: "August 2024", scheduled: 45000, received: 0, pending: 45000 },
						].map((month, index) => (
							<div key={index} className="flex items-center justify-between p-4 border rounded-lg">
								<div className="flex items-center gap-4">
									<div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
										<Icon icon="solar:calendar-bold-duotone" size={20} className="text-blue-600" />
									</div>
									<div>
										<Text className="font-semibold">{month.month}</Text>
										<Text variant="body2" className="text-gray-500">
											Scheduled: ${month.scheduled.toLocaleString()} • Received: ${month.received.toLocaleString()}
										</Text>
									</div>
								</div>
								<div className="flex items-center gap-4">
									<div className="text-right">
										<Text className="font-semibold text-orange-600">${month.pending.toLocaleString()}</Text>
										<Text variant="body2" className="text-gray-500">
											Pending
										</Text>
									</div>
									<Badge variant="default" className="bg-orange-100 text-orange-800">
										{((month.received / month.scheduled) * 100).toFixed(1)}% Complete
									</Badge>
								</div>
							</div>
						))}
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
