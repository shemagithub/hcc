import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";

export const financeNavData = [
	{
		name: "sys.nav.finance_section",
		items: [
			{
				title: "Dashboard",
				path: "/finance/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.transactions",
		items: [
			{
				title: "Opportunities",
				path: "/projects/opportunities",
				icon: <Icon icon="solar:target-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.projects.proposal",
				path: "/projects/proposals",
				icon: <Icon icon="solar:document-add-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.collaboration.messenger",
				path: "/finance/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-dots-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.collaboration.discussion",
				path: "/finance/collaboration/discussion",
				icon: <Icon icon="solar:chat-square-call-bold-duotone" size="24" />,
			},
			{
				title: "Invoices",
				path: "/finance/invoices",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
				info: <Badge variant="warning">12</Badge>,
				children: [
					{
						title: "All Invoices",
						path: "/finance/invoices",
						icon: <Icon icon="solar:document-bold-duotone" size="20" />,
					},
					{
						title: "Create Invoice",
						path: "/finance/invoices/create",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
					{
						title: "Paid Invoices",
						path: "/finance/invoices/paid",
						icon: <Icon icon="solar:check-circle-bold-duotone" size="20" />,
					},
					{
						title: "Unpaid Invoices",
						path: "/finance/invoices/unpaid",
						icon: <Icon icon="solar:clock-circle-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Payments",
				path: "/finance/payments",
				icon: <Icon icon="solar:card-2-bold-duotone" size="24" />,
				children: [
					{
						title: "Payment History",
						path: "/finance/payments",
						icon: <Icon icon="solar:history-bold-duotone" size="20" />,
					},
					{
						title: "Record Payment",
						path: "/finance/payments/record",
						icon: <Icon icon="solar:card-add-bold-duotone" size="20" />,
					},
					{
						title: "Payment Verification",
						path: "/finance/payments/verify",
						icon: <Icon icon="solar:shield-check-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Expenses",
				path: "/finance/expenses",
				icon: <Icon icon="solar:receipt-bold-duotone" size="24" />,
				children: [
					{
						title: "All Expenses",
						path: "/finance/expenses",
						icon: <Icon icon="solar:receipt-bold-duotone" size="20" />,
					},
					{
						title: "Add Expense",
						path: "/finance/expenses/add",
						icon: <Icon icon="solar:receipt-add-bold-duotone" size="20" />,
					},
					{
						title: "Expense Categories",
						path: "/finance/expenses/categories",
						icon: <Icon icon="solar:folder-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.budget_reports",
		items: [
			{
				title: "Budget Management",
				path: "/finance/budget",
				icon: <Icon icon="solar:chart-square-bold-duotone" size="24" />,
				children: [
					{
						title: "Project Budgets",
						path: "/finance/budget/projects",
						icon: <Icon icon="solar:folder-open-bold-duotone" size="20" />,
					},
					{
						title: "Department Budgets",
						path: "/finance/budget/departments",
						icon: <Icon icon="solar:buildings-bold-duotone" size="20" />,
					},
					{
						title: "Budget Analysis",
						path: "/finance/budget/analysis",
						icon: <Icon icon="solar:chart-2-bold-duotone" size="20" />,
					},
					{
						title: "Profit/Loss Reports",
						path: "/finance/budget/profit-loss",
						icon: <Icon icon="solar:graph-up-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Financial Reports",
				path: "/finance/reports",
				icon: <Icon icon="solar:chart-bold-duotone" size="24" />,
				children: [
					{
						title: "Monthly Reports",
						path: "/finance/reports/monthly",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "Quarterly Reports",
						path: "/finance/reports/quarterly",
						icon: <Icon icon="solar:calendar-mark-bold-duotone" size="20" />,
					},
					{
						title: "Yearly Reports",
						path: "/finance/reports/yearly",
						icon: <Icon icon="solar:calendar-add-bold-duotone" size="20" />,
					},
					{
						title: "Custom Reports",
						path: "/finance/reports/custom",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.projects_contracts",
		items: [
			{
				title: "Project Financials",
				path: "/finance/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
				children: [
					{
						title: "Project Funding",
						path: "/finance/projects/funding",
						icon: <Icon icon="solar:wallet-money-bold-duotone" size="20" />,
					},
					{
						title: "Project Expenses",
						path: "/finance/projects/expenses",
						icon: <Icon icon="solar:receipt-bold-duotone" size="20" />,
					},
					{
						title: "Project Profits",
						path: "/finance/projects/profits",
						icon: <Icon icon="solar:chart-2-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Contract Management",
				path: "/finance/contracts",
				icon: <Icon icon="solar:document-bold-duotone" size="24" />,
				children: [
					{
						title: "All Contracts",
						path: "/finance/contracts",
						icon: <Icon icon="solar:document-bold-duotone" size="20" />,
					},
					{
						title: "Payment Schedules",
						path: "/finance/contracts/schedules",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "Renewal Alerts",
						path: "/finance/contracts/renewals",
						icon: <Icon icon="solar:bell-bing-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.stakeholders",
		items: [
			{
				title: "Clients & Vendors",
				path: "/finance/stakeholders",
				icon: <Icon icon="solar:users-group-rounded-bold-duotone" size="24" />,
				children: [
					{
						title: "Client Billing",
						path: "/finance/stakeholders/clients",
						icon: <Icon icon="solar:user-bold-duotone" size="20" />,
					},
					{
						title: "Vendor Payments",
						path: "/finance/stakeholders/vendors",
						icon: <Icon icon="solar:buildings-bold-duotone" size="20" />,
					},
					{
						title: "Supplier Invoices",
						path: "/finance/stakeholders/suppliers",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Staff Payroll",
				path: "/finance/payroll",
				icon: <Icon icon="solar:users-group-two-rounded-bold-duotone" size="24" />,
				children: [
					{
						title: "Salary Payments",
						path: "/finance/payroll/salaries",
						icon: <Icon icon="solar:wallet-money-bold-duotone" size="20" />,
					},
					{
						title: "Deductions",
						path: "/finance/payroll/deductions",
						icon: <Icon icon="solar:minus-circle-bold-duotone" size="20" />,
					},
					{
						title: "Bonuses",
						path: "/finance/payroll/bonuses",
						icon: <Icon icon="solar:add-circle-bold-duotone" size="20" />,
					},
					{
						title: "Tax Management",
						path: "/finance/payroll/taxes",
						icon: <Icon icon="solar:calculator-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.ai_super_agents",
		items: [
			{
				title: "AI Super Agents™️ Configuration",
				path: "/finance/ai-super-agents",
				icon: <Icon icon="solar:magic-stick-3-bold-duotone" size="24" />,
				children: [
					{
						title: "Configuration",
						path: "/finance/ai-super-agents",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
					{
						title: "Invoice Checker",
						path: "/finance/ai-super-agents/invoice-checker",
						icon: <Icon icon="solar:document-check-bold-duotone" size="20" />,
					},
					{
						title: "Proposal Builder",
						path: "/finance/ai-super-agents/proposal-builder",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
					{
						title: "Contract Analyzer",
						path: "/finance/ai-super-agents/contract-analyzer",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
					{
						title: "Project Health Dashboard",
						path: "/finance/ai-super-agents/project-health",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/finance/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.requests",
		items: [
			{
				title: "My Leave",
				path: "/finance/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/finance/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.system_settings",
		items: [
			{
				title: "Notifications",
				path: "/finance/notifications",
				icon: <Icon icon="solar:bell-bing-bold-duotone" size="24" />,
				info: <Badge variant="destructive">5</Badge>,
			},
			{
				title: "User Profile",
				path: "/finance/profile",
				icon: <Icon icon="solar:user-bold-duotone" size="24" />,
			},
			{
				title: "Settings",
				path: "/finance/settings",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
			},
			{
				title: "Logout",
				path: "/auth/login",
				icon: <Icon icon="solar:logout-2-bold-duotone" size="24" />,
			},
		],
	},
];
