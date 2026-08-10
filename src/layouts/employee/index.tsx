import { Navigate } from "react-router";
import { useStaffInfo } from "@/store/staffStore";
import { employeeNavData } from "../dashboard/nav/nav-data/nav-data-employee";
import { usePortalAccess, useRoleAccess } from "@/hooks/use-role-access";
import { usePortalNavData } from "@/hooks/use-portal-nav-data";
import { ThemeLayout } from "#/enum";
import Logo from "@/components/logo";
import { between, down, useMediaQuery } from "@/hooks";
import { useSettings } from "@/store/settingStore";
import Header from "../dashboard/header";
import Main from "../dashboard/main";
import { NavHorizontalLayout, NavMobileLayout, NavVerticalLayout } from "../dashboard/nav";
import { useEffect, useState } from "react";

export default function EmployeeLayout() {
	const staff = useStaffInfo();
	const hasPortalAccess = usePortalAccess("employee");
	const { isSuperAdmin } = useRoleAccess();
	const [isLoading, setIsLoading] = useState(true);
	const isMobile = useMediaQuery(down("md"));

	useEffect(() => {
		const checkStaffInfo = () => {
			if (staff && Object.keys(staff).length > 0 && staff.role) {
				setIsLoading(false);
				return;
			}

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

			setTimeout(() => setIsLoading(false), 1000);
		};

		checkStaffInfo();
	}, [staff]);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="text-muted-foreground">Loading...</div>
			</div>
		);
	}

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

	if (!hasPortalAccess && !isSuperAdmin) {
		console.log(
			"User does not have employee portal access. Role:",
			userRole,
			"Portal:",
			staff?.roleControlPanel || staff?.controlPanel,
		);
		return <Navigate to="/dashboard" replace />;
	}

	return (
		<div data-slot="slash-layout-root" className="w-full min-h-screen bg-background">
			{isMobile ? <MobileLayout /> : <PcLayout />}
		</div>
	);
}

function MobileLayout() {
	const filteredNavData = usePortalNavData(employeeNavData);
	return (
		<>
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
	const filteredNavData = usePortalNavData(employeeNavData);
	return (
		<>
			<Header leftSlot={<Logo />} />
			<NavHorizontalLayout data={filteredNavData} />
			<Main />
		</>
	);
}

function PcVerticalLayout() {
	const settings = useSettings();
	const { themeLayout } = settings;
	const filteredNavData = usePortalNavData(employeeNavData);
	const isTablet = useMediaQuery(between("md", "lg"));

	const effectiveLayout = isTablet ? ThemeLayout.Mini : themeLayout;
	const mainPaddingLeft =
		effectiveLayout === ThemeLayout.Vertical ? "var(--layout-nav-width)" : "var(--layout-nav-width-mini)";

	return (
		<>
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
