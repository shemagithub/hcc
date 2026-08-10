/** Standard JSON envelope returned by the HCC backend. */
export interface ApiResponse<T = unknown> {
	success: boolean;
	data: T;
	message?: string;
	pagination?: {
		page: number;
		limit: number;
		total: number;
	};
	stats?: Record<string, unknown>;
}

export function isApiResponse<T = unknown>(value: unknown): value is ApiResponse<T> {
	return !!value && typeof value === "object" && "success" in value && "data" in value;
}

/** Extract `data` from `{ success, data }` or return the value as-is. */
export function unwrapApiData<T>(value: ApiResponse<T> | T): T {
	if (isApiResponse<T>(value)) {
		return value.data;
	}
	return value as T;
}

export function getApiErrorMessage(error: unknown, fallback = "Request failed"): string {
	if (!error || typeof error !== "object") {
		return fallback;
	}

	const err = error as {
		message?: string;
		response?: { data?: { message?: string; error?: string } };
	};

	return err.response?.data?.message || err.response?.data?.error || err.message || fallback;
}
