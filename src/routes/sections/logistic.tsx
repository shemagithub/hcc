import { Navigate, type RouteObject } from "react-router";
import LogisticLayout from "@/layouts/logistic";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const logisticRoutes: RouteObject[] = [
	{
		path: "logistic",
		element: (
			<LoginAuthGuard>
				<LogisticLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/logistic/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/logistic/dashboard") },
			// Trips Management
			{ path: "trips", element: Component("/pages/transport/trips") },
			{ path: "trips/planning", element: Component("/pages/transport/trips") },
			{ path: "trips/tracking", element: Component("/pages/transport/trips") },
			// Vehicle Management
			{ path: "vehicles", element: Component("/pages/transport/vehicles") },
			{ path: "vehicles/assignments", element: Component("/pages/transport/vehicles/assignments") },
			{ path: "vehicles/status", element: Component("/pages/transport/vehicles/status") },
			// Fuel Management
			{ path: "fuel", element: Component("/pages/transport/fuel") },
			{ path: "fuel/efficiency", element: Component("/pages/transport/fuel") },
			{ path: "fuel/reports", element: Component("/pages/reports/fuel-transport") },
			// Maintenance
			{ path: "maintenance", element: Component("/pages/transport/maintenance") },
			{ path: "maintenance/upcoming", element: Component("/pages/transport/maintenance") },
			{ path: "maintenance/history", element: Component("/pages/transport/maintenance") },
			// Drivers
			{ path: "drivers", element: Component("/pages/teams/drivers") },
			{ path: "drivers/assignments", element: Component("/pages/teams/drivers") },
			{ path: "drivers/performance", element: Component("/pages/teams/drivers") },
			// Projects (Linked View)
			{ path: "projects", element: Component("/pages/projects/dashboard") },
			{ path: "projects/vehicles", element: Component("/pages/projects/dashboard") },
			{ path: "projects/fuel", element: Component("/pages/projects/dashboard") },
			// Shipments
			{ path: "shipments", element: Component("/pages/logistic/shipments") },
			{ path: "shipments/create", element: Component("/pages/logistic/shipments/create") },
			{ path: "shipments/in-transit", element: Component("/pages/logistic/shipments") },
			{ path: "shipments/delivered", element: Component("/pages/logistic/shipments") },
			// Deliveries
			{ path: "deliveries", element: Component("/pages/logistic/deliveries") },
			{ path: "deliveries/tracking", element: Component("/pages/logistic/deliveries") },
			{ path: "deliveries/reports", element: Component("/pages/logistic/deliveries") },
			// Warehouse
			{ path: "warehouse", element: Component("/pages/logistic/warehouse") },
			{ path: "warehouse/stock", element: Component("/pages/logistic/warehouse") },
			{ path: "warehouse/movements", element: Component("/pages/logistic/warehouse") },
			// Inventory
			{ path: "inventory", element: Component("/pages/logistic/inventory") },
			{ path: "inventory/add", element: Component("/pages/logistic/inventory") },
			{ path: "inventory/alerts", element: Component("/pages/logistic/inventory") },
			// Reports
			{ path: "reports", element: Component("/pages/reports/fuel-transport") },
			{ path: "reports/fleet", element: Component("/pages/reports/fuel-transport") },
			{ path: "reports/deliveries", element: Component("/pages/reports/fuel-transport") },
			{ path: "reports/fuel", element: Component("/pages/reports/fuel-transport") },
			{ path: "reports/costs", element: Component("/pages/reports/fuel-transport") },
			// Collaboration (accessible to all)
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			// Notifications
			{ path: "notifications", element: Component("/pages/logistic/notifications") },
			// Settings
			{ path: "settings", element: Component("/pages/settings/system") },
			// AI Super Agents
			{ path: "ai-super-agents", element: Component("/pages/logistic/ai-super-agents") },
			{
				path: "ai-super-agents/invoice-checker",
				element: Component("/pages/logistic/ai-super-agents/invoice-checker"),
			},
			{
				path: "ai-super-agents/proposal-builder",
				element: Component("/pages/logistic/ai-super-agents/proposal-builder"),
			},
			{
				path: "ai-super-agents/contract-analyzer",
				element: Component("/pages/logistic/ai-super-agents/contract-analyzer"),
			},
			{ path: "ai-super-agents/project-health", element: Component("/pages/logistic/ai-super-agents/project-health") },
			{ path: "brain-ai-assistant", element: Component("/pages/logistic/brain-ai-assistant") },
			// Profile & Settings
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
