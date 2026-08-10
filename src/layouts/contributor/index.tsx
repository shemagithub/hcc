import { Navigate } from "react-router";
import { useStaffInfo } from "@/store/staffStore";
import { usePortalNavData } from "@/hooks/use-portal-nav-data";
import { contributorNavData } from "../dashboard/nav/nav-data/nav-data-contributor";
import { ThemeLayout } from "#/enum";
import Logo from "@/components/logo";
import { between, down, useMediaQuery } from "@/hooks";
import { useSettings } from "@/store/settingStore";
import Header from "../dashboard/header";
import Main from "../dashboard/main";
import { NavHorizontalLayout, NavMobileLayout, NavVerticalLayout } from "../dashboard/nav";
import { useEffect, useState } from "react";
import { canAccessPortal, getPortalHomePath } from "@/utils/portal-routing";

export default function ContributorLayout() {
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
				} catch (error) {
					console.error("Error parsing staff info:", error);
				}
			}

			setTimeout(() => setIsLoading(false), 1000);
		};

		checkStaffInfo();
	}, [staff]);

	if (isLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center">
				<div className="text-muted-foreground">Loading...</div>
			</div>
		);
	}

	if (!canAccessPortal("contributor", staff)) {
		return <Navigate to={getPortalHomePath(staff)} replace />;
	}

	return (
		<div data-slot="slash-layout-root" className="min-h-screen w-full bg-background">
			{isMobile ? <MobileLayout /> : <PcLayout />}
		</div>
	);
}

function MobileLayout() {
	const filteredNavData = usePortalNavData(contributorNavData);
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
	const filteredNavData = usePortalNavData(contributorNavData);
	return (
		<>
			<Header leftSlot={<Logo />} />
			<NavHorizontalLayout data={filteredNavData} />
			<Main />
		</>
	);
}

function PcVerticalLayout() {
	const filteredNavData = usePortalNavData(contributorNavData);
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
				className="relative flex min-h-screen w-full flex-col transition-[padding] duration-300 ease-in-out"
				style={{ paddingLeft: mainPaddingLeft }}
			>
				<Header leftSlot={<NavMobileLayout data={filteredNavData} />} />
				<Main />
			</div>
		</>
	);
}
