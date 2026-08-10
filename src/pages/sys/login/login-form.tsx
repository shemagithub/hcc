import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { StaffSignInReq } from "@/api/services/staffAuthService";
import { useStaffSignIn } from "@/store/staffStore";
import { Button } from "@/ui/button";
import { Checkbox } from "@/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/ui/form";
import { Input } from "@/ui/input";
import { cn } from "@/utils";
import { getPortalHomePath } from "@/utils/portal-routing";
import { Icon } from "@/components/icon";
import { LoginStateEnum, useLoginStateContext } from "./providers/login-provider";

export function LoginForm({ className, ...props }: React.ComponentPropsWithoutRef<"form">) {
	const { t } = useTranslation();
	const [loading, setLoading] = useState(false);
	const [remember, setRemember] = useState(true);
	const [showPassword, setShowPassword] = useState(false);
	const navigatge = useNavigate();

	const { loginState, setLoginState } = useLoginStateContext();
	const signIn = useStaffSignIn();

	const form = useForm<StaffSignInReq>({
		defaultValues: {
			email: "",
			password: "",
		},
	});

	if (loginState !== LoginStateEnum.LOGIN) return null;

	const handleFinish = async (values: StaffSignInReq) => {
		setLoading(true);
		console.log("Login attempt with:", { email: values.email });

		try {
			if (!values.email || !values.password) {
				toast.error("Please enter both email and password.", {
					closeButton: true,
				});
				return;
			}

			const response = await signIn(values);
			console.log("Authentication response:", response);

			const staffInfo = response?.data;
			console.log("Staff info:", staffInfo);

			if (!staffInfo || !staffInfo.id) {
				toast.error("Invalid response from server. Please try again.", {
					closeButton: true,
				});
				return;
			}

			if (staffInfo.status !== "active") {
				console.log("Account not active:", staffInfo.status);
				toast.error("Account is not active. Please contact administrator.", {
					closeButton: true,
				});
				return;
			}

			const homePath = getPortalHomePath(staffInfo);
			console.log("[LOGIN] Portal home path:", homePath, {
				role: staffInfo.role,
				controlPanel: (staffInfo as { controlPanel?: string }).controlPanel,
			});

			toast.success("Login successful! Redirecting to your portal...", {
				closeButton: true,
			});
			navigatge(homePath, { replace: true });
		} catch (error: any) {
			console.error("Login error:", error);

			if (error.message.includes("Invalid credentials") || error.message.includes("401")) {
				toast.error("Bad credentials. Please check your email and password.", {
					closeButton: true,
				});
			} else if (error.message.includes("Account is not active")) {
				toast.error("Account is not active. Please contact administrator.", {
					closeButton: true,
				});
			} else if (error.message.includes("Network Error") || error.message.includes("ERR_NETWORK")) {
				toast.error("Network error. Please check your connection and try again.", {
					closeButton: true,
				});
			} else if (error.message.includes("Invalid staff data")) {
				toast.error("Invalid response from server. Please try again.", {
					closeButton: true,
				});
			} else {
				toast.error(error.message || "Login failed. Please try again.", {
					closeButton: true,
				});
			}
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className={cn("flex flex-col gap-6", className)}>
			<Form {...form} {...props}>
				<form onSubmit={form.handleSubmit(handleFinish)} className="space-y-4">
					<div className="flex flex-col items-center gap-2 text-center">
						<h1 className="text-2xl font-bold">Staff Login</h1>
						<p className="text-balance text-sm text-muted-foreground">Enter your credentials to access the system</p>
					</div>

					<FormField
						control={form.control}
						name="email"
						rules={{
							required: "Email is required",
							pattern: {
								value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
								message: "Please enter a valid email address",
							},
						}}
						render={({ field }) => (
							<FormItem>
								<FormLabel>Email Address</FormLabel>
								<FormControl>
									<Input type="email" placeholder="Enter your email address" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name="password"
						rules={{ required: "Password is required" }}
						render={({ field }) => (
							<FormItem>
								<FormLabel>Password</FormLabel>
								<FormControl>
									<div className="relative">
										<Input
											type={showPassword ? "text" : "password"}
											placeholder="Enter your password"
											{...field}
											suppressHydrationWarning
											className="pr-10"
										/>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
											onClick={() => setShowPassword(!showPassword)}
											aria-label={showPassword ? "Hide password" : "Show password"}
										>
											<Icon
												icon={showPassword ? "solar:eye-slash-bold-duotone" : "solar:eye-bold-duotone"}
												size={20}
												className="text-muted-foreground hover:text-foreground transition-colors"
											/>
										</Button>
									</div>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<div className="flex flex-row justify-between">
						<div className="flex items-center space-x-2">
							<Checkbox
								id="remember"
								checked={remember}
								onCheckedChange={(checked) => setRemember(checked === "indeterminate" ? false : checked)}
							/>
							<label
								htmlFor="remember"
								className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
							>
								{t("sys.login.rememberMe")}
							</label>
						</div>
						<Button variant="link" onClick={() => setLoginState(LoginStateEnum.RESET_PASSWORD)} size="sm">
							{t("sys.login.forgetPassword")}
						</Button>
					</div>

					<Button type="submit" className="w-full" disabled={loading}>
						{loading && <Loader2 className="animate-spin mr-2" />}
						{loading ? "Authenticating..." : "Sign In"}
					</Button>

					<div className="text-center text-sm">
						{t("sys.login.noAccount")}
						<Button variant="link" className="px-1" onClick={() => setLoginState(LoginStateEnum.REGISTER)}>
							{t("sys.login.signUpFormTitle")}
						</Button>
					</div>
				</form>
			</Form>
		</div>
	);
}

export default LoginForm;
