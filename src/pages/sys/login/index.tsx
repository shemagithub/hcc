import { Navigate } from "react-router";
import PlaceholderImg from "@/assets/images/background/placeholder.svg";
import LocalePicker from "@/components/locale-picker";
import Logo from "@/components/logo";
import { GLOBAL_CONFIG } from "@/global-config";
import SettingButton from "@/layouts/components/setting-button";
import { useStaffToken } from "@/store/staffStore";
import { AnimatedText } from "./components/animated-text";
import LoginForm from "./login-form";
import { LoginProvider } from "./providers/login-provider";
import RegisterForm from "./register-form";
import ResetForm from "./reset-form";

function LoginPage() {
	const token = useStaffToken();

	// Check if user is already authenticated
	if (token.accessToken) {
		return <Navigate to={GLOBAL_CONFIG.defaultRoute} replace />;
	}

	return (
		<div className="relative grid min-h-svh lg:grid-cols-2 bg-background">
			<div className="flex flex-col gap-4 p-6 md:p-10">
				<div className="flex justify-center gap-2 md:justify-start">
					<div className="flex items-center cursor-pointer">
						<Logo size={52} />
					</div>
				</div>
				<div className="flex flex-1 items-center justify-center">
					<div className="w-full max-w-xs">
						<LoginProvider>
							<LoginForm />
							<RegisterForm />
							<ResetForm />
						</LoginProvider>
					</div>
				</div>
			</div>

			<div className="relative hidden bg-background-paper lg:block">
				<img
					src={PlaceholderImg}
					alt="placeholder img"
					className="absolute inset-0 h-full w-full object-cover dark:brightness-[0.5] dark:grayscale"
				/>
				{/* Enhanced overlay with gradient */}
				<div className="absolute inset-0 bg-gradient-to-br from-black/50 via-black/40 to-black/60" />
				<div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/20" />

				{/* Animated text overlay */}
				<AnimatedText
					title="Holistic Consulting Center (HCC) Ltd"
					subtitle="Pioneering holistic approaches to infrastructure and environmental management"
				/>
			</div>

			<div className="absolute right-2 top-0 flex flex-row">
				<LocalePicker />
				<SettingButton />
			</div>
		</div>
	);
}
export default LoginPage;
