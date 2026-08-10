import { Outlet, Navigate } from "react-router";
import { useStaffInfo } from "@/store/staffStore";
import { usePortalNavData } from "@/hooks/use-portal-nav-data";
import { teamSkillsNavData } from "../dashboard/nav/nav-data/nav-data-team-skills";
import { ThemeLayout } from "#/enum";
import Logo from "@/components/logo";
import { between, down, useMediaQuery } from "@/hooks";
import { useSettings } from "@/store/settingStore";
import Header from "../dashboard/header";
import Main from "../dashboard/main";
import { NavHorizontalLayout, NavMobileLayout, NavVerticalLayout } from "../dashboard/nav";
import { useEffect, useState } from "react";

export default function TeamSkillsLayout() {
	const staff = useStaffInfo();
	const [isLoading, setIsLoading] = useState(true);
	const isMobile = useMediaQuery(down("md")); // Call all hooks before any conditional returns

	useEffect(() => {
		// Check if staff info exists in store or localStorage
		const checkStaffInfo = () => {
			if (staff && Object.keys(staff).length > 0 && staff.role) {
				setIsLoading(false);
				return;
			}

			// Fallback: check localStorage
			const storedStaffInfo = localStorage.getItem("staffInfo");
			if (storedStaffInfo) {
				try {
					const parsed = JSON.parse(storedStaffInfo);
					if (parsed && parsed.role) {
						setIsLoading(false);
						return;
					}
				} catch (e) {
					console.error("Error parsing staff info:", e);
				}
			}

			// If still no staff info after a short delay, allow render
			setTimeout(() => setIsLoading(false), 1000);
		};

		checkStaffInfo();
	}, [staff]);

	// Show loading while checking staff info
	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-muted-foreground">Loading...</div>
			</div>
		);
	}

	// Get role from staff or localStorage
	const userRole =
		staff?.role ||
		(() => {
			try {
				const stored = localStorage.getItem("staffInfo");
				if (stored) {
					const parsed = JSON.parse(stored);
					return parsed?.role || "";
				}
			} catch (e) {
				console.error("Error reading staff info:", e);
			}
			return "";
		})();

	const roleLower = (userRole || "").toLowerCase();
	const controlPanel = (staff?.controlPanel || (staff as any)?.control_panel || "").toLowerCase().trim();

	// Check if user is assigned to team-skills control panel (highest priority)
	const isTeamSkillsControlPanel =
		controlPanel === "team-skills" ||
		controlPanel === "team_skills" ||
		controlPanel === "team skills" ||
		controlPanel.includes("team-skills") ||
		controlPanel.includes("team_skills");

	// Allow access for:
	// 1. Users assigned to team-skills control panel (regardless of role)
	// 2. Admin users (for staff management)
	// 3. Skilled staff roles (Designer, Engineer, Technician, etc.)
	const allowedRoles = [
		"admin", // Admin role for full staff management access
		"designer",
		"engineer",
		"technician",
		"developer",
		"architect",
		"consultant",
		"specialist",
		"analyst",
		"team skills",
		"skilled staff",
		"team member",
		"team lead",
		"manager",
	];

	const hasAccess = isTeamSkillsControlPanel || allowedRoles.some((role) => roleLower.includes(role));

	if (!hasAccess) {
		console.log(
			"User role does not match Team Skills access. Current role:",
			userRole,
			"Control Panel:",
			controlPanel,
			"Staff object:",
			staff,
		);
		// Redirect to regular dashboard if not authorized
		return <Navigate to="/dashboard" replace />;
	}

	return (
		<div data-slot="slash-layout-root" className="w-full min-h-screen bg-background">
			{isMobile ? <MobileLayout /> : <PcLayout />}
		</div>
	);
}

function MobileLayout() {
	const filteredNavData = usePortalNavData(teamSkillsNavData);
	return (
		<>
			{/* Sticky Header */}
			<Header leftSlot={<NavMobileLayout data={filteredNavData} />} />
			<Main />
		</>
	);
}

function PcLayout() {
	const { themeLayout } = useSettings();

	if (themeLayout === ThemeLayout.Horizontal) return <PcHorizontalLayout />;
	return <PcVerticalLayout />;
}

function PcHorizontalLayout() {
	const filteredNavData = usePortalNavData(teamSkillsNavData);
	return (
		<>
			{/* Sticky Header */}
			<Header leftSlot={<Logo />} />
			{/* Sticky Nav */}
			<NavHorizontalLayout data={filteredNavData} />

			<Main />
		</>
	);
}

function PcVerticalLayout() {
	const filteredNavData = usePortalNavData(teamSkillsNavData);
	const settings = useSettings();
	const { themeLayout } = settings;
	const isTablet = useMediaQuery(between("md", "lg"));

	// On tablets, use mini layout for better space utilization
	const effectiveLayout = isTablet ? ThemeLayout.Mini : themeLayout;
	const mainPaddingLeft =
		effectiveLayout === ThemeLayout.Vertical ? "var(--layout-nav-width)" : "var(--layout-nav-width-mini)";

	return (
		<>
			{/* Fixed Header */}
			<NavVerticalLayout data={filteredNavData} />

			<div
				className="relative w-full min-h-screen flex flex-col transition-[padding] duration-300 ease-in-out"
				style={{
					paddingLeft: mainPaddingLeft,
				}}
			>
				<Header leftSlot={<NavMobileLayout data={filteredNavData} />} />
				<Main />
			</div>
		</>
	);
}
