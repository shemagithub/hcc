import { cn } from "@/utils";
import { NavLink } from "react-router";
import hccLogo from "@/assets/images/brand/hcc-logo.png";
import hccMark from "@/assets/images/brand/hcc-mark.svg";

interface Props {
	/** Height in pixels for the logo image */
	size?: number | string;
	className?: string;
	/**
	 * full — horizontal logo with wordmark (default)
	 * mark — circular HCC emblem only (compact nav / favicon-style)
	 */
	variant?: "full" | "mark";
}

function Logo({ size = 48, className, variant = "full" }: Props) {
	const height = typeof size === "number" ? size : Number.parseInt(String(size), 10) || 48;
	const isMark = variant === "mark";

	return (
		<NavLink
			to="/"
			className={cn("inline-flex items-center shrink-0", className)}
			aria-label="Holistic Consulting Center"
		>
			<img
				src={isMark ? hccMark : hccLogo}
				alt="Holistic Consulting Center"
				height={height}
				width={isMark ? height : Math.round(height * 2.46)}
				className={cn("object-contain object-left", isMark ? "w-auto" : "w-auto max-w-[280px]")}
				style={{ height }}
				draggable={false}
			/>
		</NavLink>
	);
}

export default Logo;
