import { z } from "zod";

const booleanString = z
	.string()
	.optional()
	.superRefine((value, ctx) => {
		if (
			value === undefined ||
			value === "" ||
			value === "true" ||
			value === "false"
		) {
			return;
		}
		ctx.addIssue({
			code: z.ZodIssueCode.custom,
			message: 'must be the string "true" or "false"',
		});
	});

const optionalUrl = z
	.string()
	.optional()
	.superRefine((value, ctx) => {
		if (value === undefined || value === "") return;
		try {
			new URL(value);
		} catch {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "must be a valid URL",
			});
		}
	});

const webSocketUrl = z
	.string()
	.optional()
	.superRefine((value, ctx) => {
		if (value === undefined || value === "") return;
		let parsed: URL;
		try {
			parsed = new URL(value);
		} catch {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "must be a valid ws:// or wss:// URL",
			});
			return;
		}
		if (parsed.protocol !== "ws:" && parsed.protocol !== "wss:") {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "must use ws:// or wss://",
			});
		}
	});

const positiveIntegerString = z
	.string()
	.optional()
	.superRefine((value, ctx) => {
		if (value === undefined || value === "") return;
		const trimmed = value.trim();
		const parsed = Number(trimmed);
		if (
			!/^\d+$/.test(trimmed) ||
			!Number.isSafeInteger(parsed) ||
			parsed <= 0
		) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "must be a positive whole number of milliseconds",
			});
		}
	});

const urlOrAppPath = z
	.string()
	.optional()
	.superRefine((value, ctx) => {
		if (value === undefined || value === "" || value.startsWith("/")) return;
		try {
			new URL(value);
		} catch {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: "must be a valid URL or an app-relative path",
			});
		}
	});

const envSchema = z.object({
	// Optional: the API client falls back to /api under MSW and localhost otherwise.
	// When set it must be an absolute URL or an app-relative path.
	VITE_API_URL: urlOrAppPath,
	// Optional public status page linked from the degraded-mode banner.
	VITE_STATUS_PAGE_URL: urlOrAppPath,
	VITE_WEBSOCKET_URL: webSocketUrl,
	VITE_MESSAGES_WEBSOCKET_URL: webSocketUrl,
	VITE_ANALYTICS_ENDPOINT: urlOrAppPath,
	VITE_MSW: booleanString,
	VITE_MSW_NOTIFY_INTERVAL_MS: positiveIntegerString,
	VITE_ENABLE_ANALYTICS: booleanString,
	VITE_FLAG_DARK_MODE: booleanString,
	VITE_FLAG_PUSH_NOTIFICATIONS: booleanString,
	VITE_FLAG_MESSAGING: booleanString,
	VITE_APP_NAME: z.string().optional(),
	VITE_APP_ENV: z.string().optional(),
	VITE_STELLAR_NETWORK: z
		.string()
		.optional()
		.superRefine((value, ctx) => {
			if (value === undefined || value === "" || value === "testnet" || value === "mainnet") {
				return;
			}
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: 'must be "testnet" or "mainnet"',
			});
		}),
	VITE_STELLAR_PUBLIC_KEY: z.string().optional(),
	VITE_REALTIME_URL: optionalUrl,
});

export type AppEnv = z.infer<typeof envSchema>;

function readEnv(source: Record<string, string | boolean | undefined>): AppEnv {
	const parsed = envSchema.safeParse({
		VITE_API_URL: source.VITE_API_URL,
		VITE_STATUS_PAGE_URL: source.VITE_STATUS_PAGE_URL,
		VITE_WEBSOCKET_URL: source.VITE_WEBSOCKET_URL,
		VITE_MESSAGES_WEBSOCKET_URL: source.VITE_MESSAGES_WEBSOCKET_URL,
		VITE_ANALYTICS_ENDPOINT: source.VITE_ANALYTICS_ENDPOINT,
		VITE_MSW: source.VITE_MSW,
		VITE_MSW_NOTIFY_INTERVAL_MS: source.VITE_MSW_NOTIFY_INTERVAL_MS,
		VITE_ENABLE_ANALYTICS: source.VITE_ENABLE_ANALYTICS,
		VITE_FLAG_DARK_MODE: source.VITE_FLAG_DARK_MODE,
		VITE_FLAG_PUSH_NOTIFICATIONS: source.VITE_FLAG_PUSH_NOTIFICATIONS,
		VITE_FLAG_MESSAGING: source.VITE_FLAG_MESSAGING,
		VITE_APP_NAME: source.VITE_APP_NAME,
		VITE_APP_ENV: source.VITE_APP_ENV,
		VITE_STELLAR_NETWORK: source.VITE_STELLAR_NETWORK,
		VITE_STELLAR_PUBLIC_KEY: source.VITE_STELLAR_PUBLIC_KEY,
		VITE_REALTIME_URL: source.VITE_REALTIME_URL,
	});

	if (!parsed.success) {
		const details = parsed.error.issues
			.map((issue) => {
				const name = issue.path.join(".") || "environment";
				return `${name}: ${issue.message}`;
			})
			.join("; ");
		throw new Error(`Invalid environment configuration: ${details}`);
	}

	return parsed.data;
}

/** Validate Vite env at boot. Throws a readable error naming each bad variable. */
export function loadEnv(
	source: Record<string, string | boolean | undefined> = import.meta.env,
): AppEnv {
	return readEnv(source);
}

/**
 * Optional public status page shown in the degraded-mode banner. Returns
 * `undefined` when unset so the banner renders without a dead link.
 */
export function getStatusPageUrl(): string | undefined {
	const value = import.meta.env.VITE_STATUS_PAGE_URL;
	if (typeof value !== "string") return undefined;
	const trimmed = value.trim();
	return trimmed.length > 0 ? trimmed : undefined;
}
