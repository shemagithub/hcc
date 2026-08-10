import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useStaffInfo } from "@/store/staffStore";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";
import { useNavigate } from "react-router";
import { useState, useEffect, useCallback } from "react";
import { Progress } from "@/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { ScrollArea } from "@/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/ui/avatar";
import vehicleService from "@/api/services/vehicleService";
import {
	CostDonutChart,
	ComparisonBarChart,
	UsageAreaChart,
	HorizontalBarChart,
	GaugeChart,
	ProgressBarsChart,
} from "@/components/dashboard-charts";
import { useDashboardRefresh } from "@/hooks/use-dashboard-refresh";
import { portalPath, usePortalBasePath } from "@/hooks/use-portal-base-path";

// Mock data - will be replaced with API calls
const mockFuelLogs = [
	{ id: 1, vehicle: "Truck-001", amount: 45, cost: 67.5, date: "2024-02-14", project: "Highway Construction" },
	{ id: 2, vehicle: "Van-002", amount: 32, cost: 48.0, date: "2024-02-13", project: "Bridge Renovation" },
	{ id: 3, vehicle: "Truck-003", amount: 55, cost: 82.5, date: "2024-02-12", project: "Road Maintenance" },
	{ id: 4, vehicle: "Van-004", amount: 28, cost: 42.0, date: "2024-02-11", project: "Infrastructure Dev" },
	{ id: 5, vehicle: "Truck-001", amount: 38, cost: 57.0, date: "2024-02-10", project: "Highway Construction" },
];

const mockActiveTrips = [
	{
		id: 1,
		driver: "Mike Johnson",
		vehicle: "Truck-001",
		project: "Highway Construction",
		status: "In Progress",
		location: "Site A → Depot B",
		estimatedTime: "2h 15m",
	},
	{
		id: 2,
		driver: "Alex Rodriguez",
		vehicle: "Van-002",
		project: "Bridge Renovation",
		status: "In Progress",
		location: "Office → Client",
		estimatedTime: "1h 30m",
	},
	{
		id: 3,
		driver: "Tom Wilson",
		vehicle: "Truck-003",
		project: "Road Maintenance",
		status: "Pending",
		location: "Yard → Site C",
		estimatedTime: "2h 45m",
	},
];

const mockMessengerContacts = [
	{
		id: 1,
		name: "John Smith",
		role: "Project Manager",
		unread: 2,
		lastMessage: "Need vehicle for site visit",
		time: "5m ago",
		online: true,
	},
	{
		id: 2,
		name: "Mike Johnson",
		role: "Driver",
		unread: 0,
		lastMessage: "Trip completed successfully",
		time: "15m ago",
		online: false,
	},
	{
		id: 3,
		name: "Sarah Wilson",
		role: "Admin",
		unread: 1,
		lastMessage: "Fuel report ready",
		time: "1h ago",
		online: true,
	},
];

export default function LogisticDashboard() {
	const staff = useStaffInfo();
	const { departmentId, departmentName, departmentCode, hasDepartment } = useCurrentUserDepartment();
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [vehicles, setVehicles] = useState<any[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [staffInfo, setStaffInfo] = useState<any>(staff);

	useEffect(() => {
		// Verify staff info is loaded
		if (!staff || Object.keys(staff).length === 0) {
			// Try to load from localStorage
			const storedStaffInfo = localStorage.getItem("staffInfo");
			if (storedStaffInfo) {
				try {
					const parsed = JSON.parse(storedStaffInfo);
					console.log("Loaded staff info from localStorage:", parsed);
					setStaffInfo(parsed);
				} catch (e) {
					console.error("Error parsing staff info:", e);
				}
			}
		} else {
			setStaffInfo(staff);
		}
	}, [staff]);

	const loadVehicleData = useCallback(async () => {
		try {
			const response = await vehicleService.getVehicles();
			// Ensure we always have an array
			let vehiclesData = [];
			if (response?.data) {
				// Check if data is an array
				if (Array.isArray(response.data)) {
					vehiclesData = response.data;
				} else if (response.data.data && Array.isArray(response.data.data)) {
					// Sometimes API returns { data: { data: [...] } }
					vehiclesData = response.data.data;
				} else if (Array.isArray(response)) {
					// Sometimes response is directly an array
					vehiclesData = response;
				}
			}
			setVehicles(vehiclesData);
		} catch (error) {
			console.error("Error loading vehicles:", error);
			// Ensure vehicles is always an array even on error
			setVehicles([]);
		} finally {
			setIsLoading(false);
		}
	}, []);

	useDashboardRefresh(loadVehicleData);

	// Calculate KPIs from data - ensure vehicles is always an array
	const vehiclesArray = Array.isArray(vehicles) ? vehicles : [];
	const totalVehicles = vehiclesArray.length || 24;
	const activeVehicles = vehiclesArray.filter((v) => v.status === "active" || v.status === "in_use").length || 18;
	const availableVehicles = vehiclesArray.filter((v) => v.status === "available").length || 6;
	const maintenanceVehicles = vehiclesArray.filter((v) => v.status === "maintenance").length || 4;

	const todayFuelUsed =
		mockFuelLogs
			.filter((log) => log.date === new Date().toISOString().split("T")[0])
			.reduce((sum, log) => sum + log.amount, 0) || 245.5;
	const monthFuelUsed = mockFuelLogs.reduce((sum, log) => sum + log.amount, 0) || 6540.8;
	const todayFuelCost =
		mockFuelLogs
			.filter((log) => log.date === new Date().toISOString().split("T")[0])
			.reduce((sum, log) => sum + log.cost, 0) || 367.5;
	const plannedFuelCost = 125000;
	const actualFuelCost = 138750;
	const fuelVariance = actualFuelCost - plannedFuelCost;
	const fuelVariancePercent = ((fuelVariance / plannedFuelCost) * 100).toFixed(1);

	const tripsCompleted = 485;
	const tripsOngoing = mockActiveTrips.filter((t) => t.status === "In Progress").length || 3;
	const maintenanceDue = 5;

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Logistics Dashboard</h1>
					<Text className="text-gray-600 mt-1">
						Welcome back, {staffInfo?.firstName || staff?.firstName || "User"}{" "}
						{staffInfo?.lastName || staff?.lastName || ""} • Real-time operational overview
					</Text>
				</div>
				<div className="flex items-center gap-3">
					<Badge variant="secondary" className="bg-blue-100 text-blue-800">
						<Icon icon="solar:user-id-bold-duotone" size={16} className="mr-1" />
						{staffInfo?.role || staff?.role || "Logistic"}
					</Badge>
					{hasDepartment && departmentName && (
						<Badge variant="outline" className="bg-blue-50 text-blue-800">
							<Icon icon="solar:buildings-bold-duotone" size={16} className="mr-1" />
							{departmentName} {departmentCode ? `(${departmentCode})` : ""}
						</Badge>
					)}
					{!hasDepartment && (
						<Badge variant="outline" className="bg-yellow-50 text-yellow-800">
							<Icon icon="solar:info-circle-bold-duotone" size={16} className="mr-1" />
							No Department Assigned
						</Badge>
					)}
					<Button variant="outline" onClick={() => navigate(portalPath(portalBase, "/collaboration/messenger"))}>
						<Icon icon="solar:chat-round-dots-bold-duotone" size={16} className="mr-2" />
						Messenger
					</Button>
				</div>
			</div>

			{/* Key KPI Cards */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active Vehicles</CardTitle>
						<Icon icon="solar:car-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{totalVehicles}</div>
						<Text variant="body2" className="text-muted-foreground">
							{activeVehicles} in use, {availableVehicles} available
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Fuel Used</CardTitle>
						<Icon icon="solar:fuel-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{todayFuelUsed.toFixed(1)}L</div>
						<Text variant="body2" className="text-muted-foreground">
							Today • {monthFuelUsed.toFixed(1)}L this month
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Fuel Cost</CardTitle>
						<Icon icon="solar:dollar-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">${(actualFuelCost / 1000).toFixed(1)}K</div>
						<Text variant="body2" className={fuelVariance > 0 ? "text-red-600" : "text-green-600"}>
							{fuelVariance > 0 ? "+" : ""}
							{fuelVariancePercent}% vs planned
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Trips</CardTitle>
						<Icon icon="solar:map-point-bold-duotone" size={20} className="text-purple-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-purple-600">{tripsCompleted}</div>
						<Text variant="body2" className="text-muted-foreground">
							Completed • {tripsOngoing} ongoing
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Maintenance Due</CardTitle>
						<Icon icon="solar:wrench-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">{maintenanceDue}</div>
						<Text variant="body2" className="text-muted-foreground">
							Due within 7 days
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Alerts</CardTitle>
						<Icon icon="solar:bell-bing-bold-duotone" size={20} className="text-yellow-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-yellow-600">3</div>
						<Text variant="body2" className="text-muted-foreground">
							Overfueling, delays
						</Text>
					</CardContent>
				</Card>
			</div>

			{/* Charts Section */}
			<div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
				{/* Fuel Cost Breakdown */}
				<CostDonutChart
					title="Fuel Cost Breakdown"
					total={actualFuelCost}
					data={[
						{
							label: "Actual Cost",
							value: actualFuelCost,
							color: "#ef4444",
						},
						{
							label: "Planned Cost",
							value: plannedFuelCost,
							color: "#10b981",
						},
					]}
					currency="$"
				/>

				{/* Fuel Cost Comparison */}
				<ComparisonBarChart
					title="Fuel Cost Comparison"
					period1={{ label: "Planned", value: plannedFuelCost }}
					period2={{ label: "Actual", value: actualFuelCost }}
					currency="$"
				/>

				{/* Vehicle Status */}
				<HorizontalBarChart
					title="Vehicle Status"
					data={[
						{ label: "Active", value: activeVehicles },
						{ label: "Available", value: availableVehicles },
						{ label: "Maintenance", value: maintenanceVehicles },
					]}
					unit="vehicles"
					showTopNote={true}
					topNoteText="Active vehicles make up {percentage}% of fleet"
					color="#3b82f6"
				/>

				{/* Fuel Usage Trend */}
				<UsageAreaChart
					title="Fuel Usage Trend"
					historicalData={[
						{ date: "Week 1", value: monthFuelUsed * 0.2 },
						{ date: "Week 2", value: monthFuelUsed * 0.4 },
						{ date: "Week 3", value: monthFuelUsed * 0.6 },
						{ date: "Week 4", value: monthFuelUsed * 0.8 },
					]}
					predictedData={[{ date: "Week 5", value: monthFuelUsed }]}
					historicalLabel="Actual"
					predictedLabel="Forecast"
					predictedValue={monthFuelUsed}
					unit="L"
				/>

				{/* Fleet Utilization */}
				<GaugeChart
					title="Fleet Utilization"
					value={(activeVehicles / totalVehicles) * 100}
					maxValue={100}
					unit="%"
					color="#3b82f6"
				/>

				{/* Operational Progress */}
				<ProgressBarsChart
					title="Operational Progress"
					sections={[
						{
							label: "Trips Completed",
							current: tripsCompleted,
							target: tripsCompleted * 1.2,
							unit: "trips",
							showTarget: true,
						},
						{
							label: "Fuel Efficiency",
							current: actualFuelCost,
							target: plannedFuelCost,
							unit: "$",
							showTarget: true,
						},
					]}
				/>
			</div>

			{/* Main Content Grid */}
			<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
				{/* Left Column - Transport Overview & Fuel Monitoring */}
				<div className="lg:col-span-2 space-y-6">
					{/* Transport Overview */}
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:map-point-bold-duotone" size={20} />
									Transport Overview
								</CardTitle>
								<Button variant="outline" size="sm" onClick={() => navigate("/logistic/trips")}>
									View All
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<div className="space-y-3">
								{mockActiveTrips.map((trip) => (
									<div key={trip.id} className="flex items-center justify-between p-3 rounded-lg border">
										<div className="flex items-center gap-3 flex-1">
											<Badge variant={trip.status === "In Progress" ? "default" : "secondary"}>{trip.status}</Badge>
											<div className="flex-1">
												<Text className="font-medium">{trip.driver}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{trip.vehicle} • {trip.location}
												</Text>
												<Text variant="body2" className="text-muted-foreground">
													{trip.project} • Est: {trip.estimatedTime}
												</Text>
											</div>
										</div>
										<Icon icon="solar:radar-2-bold-duotone" size={20} className="text-blue-600" />
									</div>
								))}
							</div>
						</CardContent>
					</Card>

					{/* Fuel Monitoring Panel */}
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:fuel-bold-duotone" size={20} />
									Fuel Monitoring
								</CardTitle>
								<Button variant="outline" size="sm" onClick={() => navigate(portalPath(portalBase, "/fuel"))}>
									View All
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 gap-4 mb-4">
								<div className="p-3 rounded-lg bg-blue-50">
									<Text variant="body2" className="text-muted-foreground">
										Fuel Efficiency
									</Text>
									<Text className="text-lg font-bold">12.5 Km/L</Text>
									<Text variant="body2" className="text-green-600">
										+2.3% vs avg
									</Text>
								</div>
								<div className="p-3 rounded-lg bg-orange-50">
									<Text variant="body2" className="text-muted-foreground">
										Abnormal Consumption
									</Text>
									<Text className="text-lg font-bold text-red-600">2 Vehicles</Text>
									<Text variant="body2" className="text-red-600">
										Needs attention
									</Text>
								</div>
							</div>
							<div className="space-y-2">
								<Text className="text-sm font-medium mb-2">Recent Fuel Logs</Text>
								<ScrollArea className="h-48">
									{mockFuelLogs.map((log) => (
										<div key={log.id} className="flex items-center justify-between p-2 border-b">
											<div>
												<Text className="text-sm font-medium">{log.vehicle}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{log.project}
												</Text>
											</div>
											<div className="text-right">
												<Text className="text-sm font-medium">{log.amount}L</Text>
												<Text variant="body2" className="text-muted-foreground">
													${log.cost}
												</Text>
											</div>
										</div>
									))}
								</ScrollArea>
							</div>
						</CardContent>
					</Card>

					{/* Charts Section */}
					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:chart-bold-duotone" size={20} />
									Fuel Consumption Trend
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="h-48 flex items-center justify-center bg-muted/20 rounded-lg">
									<Text className="text-muted-foreground">Chart: Daily/Monthly fuel consumption</Text>
								</div>
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:pie-chart-bold-duotone" size={20} />
									Cost Distribution by Project
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="h-48 flex items-center justify-center bg-muted/20 rounded-lg">
									<Text className="text-muted-foreground">Chart: Project fuel costs</Text>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				{/* Right Column - Vehicle Status, Quick Actions, Messenger */}
				<div className="space-y-6">
					{/* Vehicle Status Summary */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:car-bold-duotone" size={20} />
								Vehicle Status
							</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-3">
								<div className="flex items-center justify-between p-2 rounded-lg bg-green-50">
									<div className="flex items-center gap-2">
										<Icon icon="solar:check-circle-bold-duotone" size={16} className="text-green-600" />
										<Text className="text-sm">Available</Text>
									</div>
									<Text className="font-bold text-green-600">{availableVehicles}</Text>
								</div>
								<div className="flex items-center justify-between p-2 rounded-lg bg-blue-50">
									<div className="flex items-center gap-2">
										<Icon icon="solar:car-bold-duotone" size={16} className="text-blue-600" />
										<Text className="text-sm">In Use</Text>
									</div>
									<Text className="font-bold text-blue-600">{activeVehicles}</Text>
								</div>
								<div className="flex items-center justify-between p-2 rounded-lg bg-yellow-50">
									<div className="flex items-center gap-2">
										<Icon icon="solar:wrench-bold-duotone" size={16} className="text-yellow-600" />
										<Text className="text-sm">Maintenance</Text>
									</div>
									<Text className="font-bold text-yellow-600">{maintenanceVehicles}</Text>
								</div>
								<div className="flex items-center justify-between p-2 rounded-lg bg-red-50">
									<div className="flex items-center gap-2">
										<Icon icon="solar:close-circle-bold-duotone" size={16} className="text-red-600" />
										<Text className="text-sm">Out of Service</Text>
									</div>
									<Text className="font-bold text-red-600">2</Text>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Quick Actions */}
					<Card>
						<CardHeader>
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:lightning-bold-duotone" size={20} />
								Quick Actions
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-2">
							<Button
								className="w-full justify-start"
								variant="outline"
								onClick={() => navigate("/logistic/trips/planning")}
							>
								<Icon icon="solar:map-point-add-bold-duotone" size={18} className="mr-2" />
								Add Trip
							</Button>
							<Button
								className="w-full justify-start"
								variant="outline"
								onClick={() => navigate(portalPath(portalBase, "/fuel"))}
							>
								<Icon icon="solar:fuel-bold-duotone" size={18} className="mr-2" />
								Add Fuel Log
							</Button>
							<Button
								className="w-full justify-start"
								variant="outline"
								onClick={() => navigate("/logistic/maintenance/upcoming")}
							>
								<Icon icon="solar:wrench-bold-duotone" size={18} className="mr-2" />
								Schedule Maintenance
							</Button>
							<Button className="w-full justify-start" variant="outline" onClick={() => navigate("/logistic/reports")}>
								<Icon icon="solar:document-text-bold-duotone" size={18} className="mr-2" />
								Generate Transport Report
							</Button>
						</CardContent>
					</Card>

					{/* Messenger Widget */}
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<CardTitle className="flex items-center gap-2">
									<Icon icon="solar:chat-round-dots-bold-duotone" size={20} />
									Messenger
								</CardTitle>
								<Button
									variant="ghost"
									size="sm"
									onClick={() => navigate(portalPath(portalBase, "/collaboration/messenger"))}
								>
									View All
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-64">
								<div className="space-y-2">
									{mockMessengerContacts.map((contact) => (
										<div
											key={contact.id}
											className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 cursor-pointer"
											onClick={() => navigate(portalPath(portalBase, "/collaboration/messenger"))}
										>
											<div className="relative">
												<Avatar className="h-10 w-10">
													<AvatarFallback>
														{contact.name
															.split(" ")
															.map((n) => n[0])
															.join("")}
													</AvatarFallback>
												</Avatar>
												{contact.online && (
													<div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white" />
												)}
											</div>
											<div className="flex-1 min-w-0">
												<div className="flex items-center justify-between">
													<Text className="text-sm font-medium truncate">{contact.name}</Text>
													{contact.unread > 0 && (
														<Badge variant="destructive" className="ml-2">
															{contact.unread}
														</Badge>
													)}
												</div>
												<Text variant="body2" className="text-muted-foreground truncate">
													{contact.lastMessage}
												</Text>
												<Text variant="body2" className="text-xs text-muted-foreground">
													{contact.time}
												</Text>
											</div>
										</div>
									))}
								</div>
							</ScrollArea>
							<Button
								className="w-full mt-3"
								variant="outline"
								onClick={() => navigate(portalPath(portalBase, "/collaboration/messenger"))}
							>
								<Icon icon="solar:chat-round-dots-bold-duotone" size={18} className="mr-2" />
								Open Messenger
							</Button>
						</CardContent>
					</Card>
				</div>
			</div>
		</div>
	);
}
