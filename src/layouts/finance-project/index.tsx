import { Outlet, Navigate } from "react-router";
import { useStaffInfo } from "@/store/staffStore";
import { usePortalNavData } from "@/hooks/use-portal-nav-data";
import { financeProjectNavData } from "../dashboard/nav/nav-data/nav-data-finance-project";
import { ThemeLayout } from "#/enum";
import Logo from "@/components/logo";
import { between, down, useMediaQuery } from "@/hooks";
import { useSettings } from "@/store/settingStore";
import Header from "../dashboard/header";
import Main from "../dashboard/main";
import { NavHorizontalLayout, NavMobileLayout, NavVerticalLayout } from "../dashboard/nav";
import { useEffect, useState } from "react";

export default function FinanceProjectLayout() {
	const staff = useStaffInfo();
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

	const roleLower = (userRole || "").toLowerCase();

	if (roleLower !== "financeproject") {
		console.log("User role does not match FinanceProject. Current role:", userRole);
		return <Navigate to="/dashboard" replace />;
	}

	return (
		<div data-slot="slash-layout-root" className="w-full min-h-screen bg-background">
			{isMobile ? <MobileLayout /> : <PcLayout />}
		</div>
	);
}

function MobileLayout() {
	const filteredNavData = usePortalNavData(financeProjectNavData);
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
	const filteredNavData = usePortalNavData(financeProjectNavData);
	return (
		<>
			<Header leftSlot={<Logo />} />
			<NavHorizontalLayout data={filteredNavData} />
			<Main />
		</>
	);
}

function PcVerticalLayout() {
	const filteredNavData = usePortalNavData(financeProjectNavData);
	const settings = useSettings();
	const { themeLayout } = settings;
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
