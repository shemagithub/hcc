import { Outlet } from "react-router";
import { useStaffInfo } from "@/store/staffStore";
import { usePortalNavData } from "@/hooks/use-portal-nav-data";
import { financeNavData } from "../dashboard/nav/nav-data/nav-data-finance";
import { ThemeLayout } from "#/enum";
import Logo from "@/components/logo";
import { between, down, useMediaQuery } from "@/hooks";
import { useSettings } from "@/store/settingStore";
import Header from "../dashboard/header";
import Main from "../dashboard/main";
import { NavHorizontalLayout, NavMobileLayout, NavVerticalLayout } from "../dashboard/nav";

export default function FinanceLayout() {
	const staff = useStaffInfo();

	// Check if user has Finance role
	if (staff.role !== "Finance") {
		// Redirect to regular dashboard if not Finance user
		window.location.href = "/dashboard";
		return null;
	}

	const isMobile = useMediaQuery(down("md"));

	return (
		<div data-slot="slash-layout-root" className="w-full min-h-screen bg-background">
			{isMobile ? <MobileLayout /> : <PcLayout />}
		</div>
	);
}

function MobileLayout() {
	const filteredNavData = usePortalNavData(financeNavData);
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
	const filteredNavData = usePortalNavData(financeNavData);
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
	const filteredNavData = usePortalNavData(financeNavData);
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
