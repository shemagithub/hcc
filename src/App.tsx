import { QueryClientProvider } from "@tanstack/react-query";
import { QueryClient } from "@tanstack/react-query";
import { Helmet, HelmetProvider } from "react-helmet-async";
import { MotionLazy } from "./components/animate/motion-lazy";
import { RouteLoadingProgress } from "./components/loading";
import Toast from "./components/toast";
import { GLOBAL_CONFIG } from "./global-config";
import { AntdAdapter } from "./theme/adapter/antd.adapter";
import { ThemeProvider } from "./theme/theme-provider";
import { ImageViewerProvider } from "./components/image-viewer";
import { GlobalImageHandler } from "./components/image-viewer/global-image-handler";
import { ConfirmProvider } from "./components/confirm-dialog";

function App({ children }: { children: React.ReactNode }) {
	return (
		<HelmetProvider>
			<QueryClientProvider client={new QueryClient()}>
				<ThemeProvider adapters={[AntdAdapter]}>
					<ConfirmProvider>
						<ImageViewerProvider>
							<GlobalImageHandler />
							<Helmet>
								<title>{GLOBAL_CONFIG.appName}</title>
								<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
								<link rel="icon" type="image/png" href="/logo.png" />
							</Helmet>
							<Toast />
							<RouteLoadingProgress />
							<MotionLazy>{children}</MotionLazy>
						</ImageViewerProvider>
					</ConfirmProvider>
				</ThemeProvider>
			</QueryClientProvider>
		</HelmetProvider>
	);
}

export default App;
