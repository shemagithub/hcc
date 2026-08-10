import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import { GLOBAL_CONFIG } from "@/global-config";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/ui/alert-dialog";

export type ConfirmOptions = {
	title?: string;
	message: string;
	confirmLabel?: string;
	cancelLabel?: string;
};

type ConfirmState = ConfirmOptions & { open: boolean };

type ConfirmContextValue = {
	confirm: (options: ConfirmOptions | string) => Promise<boolean>;
};

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
	const [state, setState] = useState<ConfirmState | null>(null);
	const resolveRef = useRef<((value: boolean) => void) | null>(null);

	const confirm = useCallback((options: ConfirmOptions | string) => {
		const opts: ConfirmOptions = typeof options === "string" ? { message: options } : options;

		return new Promise<boolean>((resolve) => {
			resolveRef.current = resolve;
			setState({
				...opts,
				title: opts.title ?? `${GLOBAL_CONFIG.appName} says`,
				confirmLabel: opts.confirmLabel ?? "OK",
				cancelLabel: opts.cancelLabel ?? "Cancel",
				open: true,
			});
		});
	}, []);

	const finish = useCallback((value: boolean) => {
		resolveRef.current?.(value);
		resolveRef.current = null;
		setState(null);
	}, []);

	return (
		<ConfirmContext.Provider value={{ confirm }}>
			{children}
			{state ? (
				<AlertDialog
					open={state.open}
					onOpenChange={(open) => {
						if (!open) finish(false);
					}}
				>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>{state.title}</AlertDialogTitle>
							<AlertDialogDescription>{state.message}</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel onClick={() => finish(false)}>{state.cancelLabel}</AlertDialogCancel>
							<AlertDialogAction onClick={() => finish(true)}>{state.confirmLabel}</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			) : null}
		</ConfirmContext.Provider>
	);
}

export function useConfirm() {
	const context = useContext(ConfirmContext);
	if (!context) {
		throw new Error("useConfirm must be used within ConfirmProvider");
	}
	return context;
}
