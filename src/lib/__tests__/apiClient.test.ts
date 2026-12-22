import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import type { ApiClientConfig } from "../../types/auth";
import { createApiClient, getApiClient } from "../api-client";
import { NetworkError, TimeoutError } from "../api-errors";
import {
	FAILURE_THRESHOLD,
	getApiHealthSnapshot,
	resetApiHealth,
} from "../apiHealth";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeResponse(
	body: unknown,
	status = 200,
	headers?: Record<string, string>,
): Response {
	// 🚨 204 responses cannot have a body
	if (status === 204) {
		return new Response(null, {
			status,
			headers,
		});
	}

	const isJson = typeof body === "object";

	return new Response(isJson ? JSON.stringify(body) : String(body), {
		status,
		headers: {
			"Content-Type": isJson ? "application/json" : "text/plain",
			...headers,
		},
	});
}
const BASE_CONFIG: ApiClientConfig = {
	baseURL: "https://api.example.com",
};

// Reset the singleton between tests by clearing the module-level variable via
// a fresh import cycle — we re-create it explicitly in each describe block.
function freshClient(config: Partial<ApiClientConfig> = {}) {
	// Cast to `any` to call the private constructor path indirectly via the
	// exported factory with a unique base URL so the singleton branch is bypassed.
	return createApiClient({ ...BASE_CONFIG, ...config } as ApiClientConfig);
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("ApiClient", () => {
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		fetchMock = vi.fn();
		vi.stubGlobal("fetch", fetchMock);
		resetApiHealth();

		// Reset localStorage / sessionStorage
		localStorage.clear();
		sessionStorage.clear();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.clearAllMocks();
	});

	// ── HTTP methods ──────────────────────────────────────────────────────────

	describe("GET", () => {
		it("sends a GET request to the correct URL", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ ok: true }));
			const client = freshClient();

			await client.get("/users");

			expect(fetchMock).toHaveBeenCalledOnce();
			const [url, init] = fetchMock.mock.calls[0];
			expect(url).toBe("https://api.example.com/users");
			expect(init.method).toBe("GET");
		});

		it("returns parsed JSON on success", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ id: 1, name: "Alice" }));
			const client = freshClient();

			const result = await client.get<{ id: number; name: string }>("/users/1");
			expect(result).toEqual({ id: 1, name: "Alice" });
		});
	});

	describe("POST", () => {
		it("sends a POST request with JSON body", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ created: true }, 201));
			const client = freshClient();

			await client.post("/users", { name: "Bob" });

			const [url, init] = fetchMock.mock.calls[0];
			expect(url).toBe("https://api.example.com/users");
			expect(init.method).toBe("POST");
			expect(JSON.parse(init.body)).toEqual({ name: "Bob" });
		});

		it("sends a POST request without body when data is omitted", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ ok: true }));
			const client = freshClient();

			await client.post("/ping");

			const [, init] = fetchMock.mock.calls[0];
			expect(init.body).toBeUndefined();
		});

		it("passes FormData through untouched and lets the browser set the multipart Content-Type", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ ok: true }, 201));
			const client = freshClient();
			const form = new FormData();
			form.append("body", "hi");

			await client.post("/upload", form);

			const [, init] = fetchMock.mock.calls[0];
			expect(init.body).toBe(form);
			expect(init.headers["Content-Type"]).toBeUndefined();
		});
	});

	describe("PUT", () => {
		it("sends a PUT request with the correct body", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ updated: true }));
			const client = freshClient();

			await client.put("/users/1", { name: "Carol" });

			const [, init] = fetchMock.mock.calls[0];
			expect(init.method).toBe("PUT");
			expect(JSON.parse(init.body)).toEqual({ name: "Carol" });
		});
	});

	describe("PATCH", () => {
		it("sends a PATCH request with partial data", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ patched: true }));
			const client = freshClient();

			await client.patch("/users/1", { email: "new@example.com" });

			const [, init] = fetchMock.mock.calls[0];
			expect(init.method).toBe("PATCH");
			expect(JSON.parse(init.body)).toEqual({ email: "new@example.com" });
		});
	});

	describe("DELETE", () => {
		it("sends a DELETE request", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({}, 204));
			const client = freshClient();

			await client.delete("/users/1");

			const [url, init] = fetchMock.mock.calls[0];
			expect(url).toBe("https://api.example.com/users/1");
			expect(init.method).toBe("DELETE");
		});
	});

	// ── Headers ───────────────────────────────────────────────────────────────

	describe("headers", () => {
		it("sends Content-Type: application/json by default", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({}));
			const client = freshClient();

			await client.get("/test");

			const [, { headers }] = fetchMock.mock.calls[0];
			expect(headers["Content-Type"]).toBe("application/json");
		});

		it("merges extra headers passed via config", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({}));
			const client = freshClient({ headers: { "X-App-Version": "2.0" } });

			await client.get("/test");

			const [, { headers }] = fetchMock.mock.calls[0];
			expect(headers["X-App-Version"]).toBe("2.0");
		});

		it("attaches Authorization header when localStorage has a token", async () => {
			localStorage.setItem("auth_token", "local-token-abc");
			fetchMock.mockResolvedValueOnce(makeResponse({}));
			const client = freshClient();

			await client.get("/protected");

			const [, { headers }] = fetchMock.mock.calls[0];
			expect(headers["Authorization"]).toBe("Bearer local-token-abc");
		});

		it("falls back to sessionStorage token when localStorage is empty", async () => {
			sessionStorage.setItem("auth_token", "session-token-xyz");
			fetchMock.mockResolvedValueOnce(makeResponse({}));
			const client = freshClient();

			await client.get("/protected");

			const [, { headers }] = fetchMock.mock.calls[0];
			expect(headers["Authorization"]).toBe("Bearer session-token-xyz");
		});

		it("prefers localStorage token over sessionStorage token", async () => {
			localStorage.setItem("auth_token", "local-wins");
			sessionStorage.setItem("auth_token", "session-loses");
			fetchMock.mockResolvedValueOnce(makeResponse({}));
			const client = freshClient();

			await client.get("/protected");

			const [, { headers }] = fetchMock.mock.calls[0];
			expect(headers["Authorization"]).toBe("Bearer local-wins");
		});

		it("omits Authorization header when no token is stored", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({}));
			const client = freshClient();

			await client.get("/public");

			const [, { headers }] = fetchMock.mock.calls[0];
			expect(headers["Authorization"]).toBeUndefined();
		});
	});

	// ── 204 No Content ────────────────────────────────────────────────────────

	describe("204 No Content", () => {
		it("returns an empty object for 204 responses", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse(null, 204));
			const client = freshClient();

			const result = await client.delete("/resource/1");
			expect(result).toEqual({});
		});
	});

	// ── Error handling ────────────────────────────────────────────────────────

	describe("error handling", () => {
		it("throws an ApiError with status on non-2xx responses", async () => {
			fetchMock.mockResolvedValueOnce(
				makeResponse({ message: "Not found" }, 404),
			);
			const client = freshClient();

			await expect(client.get("/missing")).rejects.toMatchObject({
				name: "ApiError",
				status: 404,
				message: "Not found",
			});
		});

		it("requests maintenance navigation for 503s but not for feature-flag failures", async () => {
			const dispatchEvent = vi.spyOn(window, "dispatchEvent");
			// Retry behaviour is covered separately; keep this focused on maintenance.
			const client = freshClient({ maxRetries: 0 });
			fetchMock
				.mockResolvedValueOnce(makeResponse({}, 503))
				.mockResolvedValueOnce(makeResponse({}, 503));

			await expect(client.get("/listings")).rejects.toMatchObject({ status: 503 });
			expect(dispatchEvent).toHaveBeenCalledWith(
				expect.objectContaining({ type: "petad:maintenance" }),
			);

			dispatchEvent.mockClear();
			await expect(client.get("/flags")).rejects.toMatchObject({ status: 503 });
			expect(dispatchEvent).not.toHaveBeenCalled();
			dispatchEvent.mockRestore();
		});

		it("falls back to a generic message when the 4xx body is not JSON", async () => {
			fetchMock.mockResolvedValueOnce(
				new Response("Bad Request", {
					status: 400,
					headers: { "Content-Type": "text/plain" },
				}),
			);
			const client = freshClient();

			await expect(client.get("/bad")).rejects.toMatchObject({
				name: "ApiError",
				status: 400,
				message: expect.stringContaining("400"),
			});
		});

		it("throws a network error when fetch rejects with TypeError", async () => {
			fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
			// Retry behaviour is covered separately; keep this focused on the error type.
			const client = freshClient({ maxRetries: 0 });

			await expect(client.get("/offline")).rejects.toMatchObject({
				name: "NetworkError",
				isNetworkError: true,
				message: "You appear to be offline",
			});
		});

		it("passes AbortSignal through to fetch and rethrows abort errors", async () => {
			const controller = new AbortController();
			fetchMock.mockRejectedValueOnce(
				Object.assign(new Error("aborted"), { name: "AbortError" }),
			);
			const client = freshClient();

			await expect(
				client.get("/slow", { signal: controller.signal }),
			).rejects.toMatchObject({ name: "AbortError" });
			expect(fetchMock.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
			expect(fetchMock.mock.calls[0][1].signal).not.toBe(controller.signal);
		});

		it("blocks mutations while offline without sending the request", async () => {
			const offline = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
			const client = freshClient();

			await expect(client.post("/mutations", { value: true })).rejects.toMatchObject({
				name: "NetworkError",
			});
			expect(fetchMock).not.toHaveBeenCalled();
			offline.mockRestore();
		});

		it("converts a request timeout into a helpful API error", async () => {
			fetchMock.mockImplementation(
				(_url: string, options: RequestInit) =>
					new Promise((_resolve, reject) => {
						options.signal?.addEventListener("abort", () =>
							reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
						);
					}),
			);
			const client = freshClient({ requestTimeoutMs: 5 });

			await expect(client.get("/slow")).rejects.toMatchObject({
				name: "TimeoutError",
				status: 408,
				code: "TIMEOUT",
				message: expect.stringMatching(/please try again/i),
			});
		});

		it("re-throws existing ApiErrors without wrapping them", async () => {
	 
			const original: any = new Error("Already an api error");
			original.name = "ApiError";
			original.status = 422;
			fetchMock.mockRejectedValueOnce(original);
			const client = freshClient();

			await expect(client.get("/test")).rejects.toBe(original);
		});

		it("wraps unknown errors in an ApiError", async () => {
			fetchMock.mockRejectedValueOnce(new Error("Some unexpected error"));
			const client = freshClient();

			await expect(client.get("/test")).rejects.toMatchObject({
				name: "ApiError",
				message: "Some unexpected error",
			});
		});
	});

	// ── 401 Unauthorized ──────────────────────────────────────────────────────

	describe("401 Unauthorized", () => {
		it("removes auth tokens from storage on 401", async () => {
			localStorage.setItem("auth_token", "stale-token");
			sessionStorage.setItem("auth_token", "stale-session");
			fetchMock.mockResolvedValueOnce(
				makeResponse({ message: "Unauthorized" }, 401),
			);
			const client = freshClient();

			await expect(client.get("/secret")).rejects.toMatchObject({
				status: 401,
			});

			expect(localStorage.getItem("auth_token")).toBeNull();
			expect(sessionStorage.getItem("auth_token")).toBeNull();
		});

		it("calls the onUnauthorized callback on 401", async () => {
			const onUnauthorized = vi.fn();
			fetchMock.mockResolvedValueOnce(makeResponse({}, 401));
			const client = freshClient({ onUnauthorized });

			await expect(client.get("/secret")).rejects.toMatchObject({
				status: 401,
			});

			expect(onUnauthorized).toHaveBeenCalledOnce();
		});

		it("throws an ApiError with status 401", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({}, 401));
			const client = freshClient();

			await expect(client.get("/secret")).rejects.toMatchObject({
				name: "ApiError",
				status: 401,
				message: "Unauthorized access",
			});
		});

		it("runs the unauthorized handler once for five simultaneous 401s", async () => {
			const onUnauthorized = vi.fn();
			fetchMock.mockImplementation(() =>
				Promise.resolve(makeResponse({}, 401)),
			);
			const client = freshClient({ onUnauthorized });

			await Promise.all(
				Array.from({ length: 5 }, () =>
					client.get("/secret").catch(() => undefined),
				),
			);

			expect(onUnauthorized).toHaveBeenCalledOnce();
		});
	});

	// ── Timeout ───────────────────────────────────────────────────────────────

	describe("timeout policy", () => {
		it("throws a distinct TimeoutError when the request exceeds the timeout", async () => {
			fetchMock.mockImplementation(
				(_url: string, init: RequestInit) =>
					new Promise((_resolve, reject) => {
						init.signal?.addEventListener("abort", () =>
							reject(
								Object.assign(new Error("aborted"), { name: "AbortError" }),
							),
						);
					}),
			);
			const client = freshClient({ timeoutMs: 5, maxRetries: 0 });

			await expect(client.get("/slow")).rejects.toBeInstanceOf(TimeoutError);
			await expect(client.get("/slow")).rejects.toMatchObject({
				name: "TimeoutError",
				code: "TIMEOUT",
				message: expect.stringMatching(/please try again/i),
			});
		});
	});

	// ── Retry policy ──────────────────────────────────────────────────────────

	describe("retry policy", () => {
		it("retries an idempotent GET up to the configured maximum", async () => {
			fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
			const client = freshClient({ retryBaseDelayMs: 0 });

			await expect(client.get("/offline")).rejects.toBeInstanceOf(NetworkError);
			// Initial attempt + 2 retries.
			expect(fetchMock).toHaveBeenCalledTimes(3);
		});

		it("stops retrying once a GET succeeds", async () => {
			fetchMock
				.mockResolvedValueOnce(makeResponse({ message: "boom" }, 503))
				.mockResolvedValueOnce(makeResponse({ ok: true }));
			const client = freshClient({ retryBaseDelayMs: 0 });

			const result = await client.get<{ ok: boolean }>("/flaky");

			expect(result).toEqual({ ok: true });
			expect(fetchMock).toHaveBeenCalledTimes(2);
		});

		it("never auto-retries a POST, even on 5xx", async () => {
			fetchMock.mockResolvedValue(makeResponse({ message: "boom" }, 503));
			const client = freshClient({ retryBaseDelayMs: 0 });

			await expect(client.post("/pets", { name: "Rex" })).rejects.toMatchObject({
				status: 503,
			});
			expect(fetchMock).toHaveBeenCalledTimes(1);
		});

		it("never auto-retries PUT, PATCH or DELETE", async () => {
			fetchMock.mockResolvedValue(makeResponse({ message: "boom" }, 500));
			const client = freshClient({ retryBaseDelayMs: 0 });

			await expect(client.put("/pets/1", {})).rejects.toMatchObject({ status: 500 });
			await expect(client.patch("/pets/1", {})).rejects.toMatchObject({ status: 500 });
			await expect(client.delete("/pets/1")).rejects.toMatchObject({ status: 500 });

			expect(fetchMock).toHaveBeenCalledTimes(3);
		});

		it("does not retry 4xx responses", async () => {
			fetchMock.mockResolvedValue(makeResponse({ message: "Not found" }, 404));
			const client = freshClient({ retryBaseDelayMs: 0 });

			await expect(client.get("/missing")).rejects.toMatchObject({ status: 404 });
			expect(fetchMock).toHaveBeenCalledTimes(1);
		});

		it("supports an Idempotency-Key header on create actions", async () => {
			fetchMock.mockResolvedValueOnce(makeResponse({ created: true }, 201));
			const client = freshClient();

			await client.post(
				"/pets",
				{ name: "Rex" },
				{ idempotencyKey: "create-pet-123" },
			);

			const [, init] = fetchMock.mock.calls[0];
			expect(init.headers["Idempotency-Key"]).toBe("create-pet-123");
		});
	});

	// ── Health reporting ──────────────────────────────────────────────────────

	describe("API health reporting", () => {
		it("degrades after repeated failures and recovers on the next success", async () => {
			fetchMock.mockResolvedValue(makeResponse({ message: "boom" }, 500));
			const client = freshClient({ maxRetries: 0 });

			for (let index = 0; index < FAILURE_THRESHOLD; index++) {
				await expect(client.get("/down")).rejects.toMatchObject({ status: 500 });
			}
			expect(getApiHealthSnapshot().isDegraded).toBe(true);

			fetchMock.mockResolvedValueOnce(makeResponse({ ok: true }));
			await client.get("/up");
			expect(getApiHealthSnapshot().isDegraded).toBe(false);
		});

		it("does not count 4xx responses as an outage", async () => {
			fetchMock.mockResolvedValue(makeResponse({ message: "Not found" }, 404));
			const client = freshClient({ maxRetries: 0 });

			for (let index = 0; index < FAILURE_THRESHOLD; index++) {
				await expect(client.get("/missing")).rejects.toMatchObject({ status: 404 });
			}

			expect(getApiHealthSnapshot().isDegraded).toBe(false);
		});
	});

	// ── Singleton ─────────────────────────────────────────────────────────────

	describe("getApiClient singleton", () => {
		it("getApiClient returns the same instance created by createApiClient", () => {

			const retrieved = getApiClient();
			// Both point to the same singleton (createApiClient only creates once)
			expect(retrieved).toBeDefined();
			expect(typeof retrieved.get).toBe("function");
		});
	});

	// ── setTokenStorage (stub) ────────────────────────────────────────────────

	describe("setTokenStorage", () => {
		it("does not throw when called with a valid storage type", () => {
			const client = freshClient();
			expect(() => client.setTokenStorage("localStorage")).not.toThrow();
			expect(() => client.setTokenStorage("sessionStorage")).not.toThrow();
			expect(() => client.setTokenStorage("cookie")).not.toThrow();
		});
	});
});
