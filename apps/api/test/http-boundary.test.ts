import { env } from "cloudflare:workers";
import { describe, expect, it } from "vite-plus/test";
import { createApp } from "../src/app";
import { AuthConfigurationError } from "../src/auth/config";
import type { AuthEnv } from "../src/auth/config";

const bindings = (): AuthEnv => ({
	...env,
	BETTER_AUTH_URL: "https://auth.example.com",
	AUTH_TRUSTED_ORIGINS: "https://app.example.com,mobile://",
});

function headerValues(response: Response, name: string) {
	return (
		response.headers
			.get(name)
			?.split(",")
			.map((value) => value.trim().toLowerCase()) ?? []
	);
}

describe("application HTTP boundary", () => {
	it("allows trusted browser preflight for versioned domain mutations", async () => {
		const response = await createApp().request(
			"https://auth.example.com/api/not-implemented",
			{
				method: "OPTIONS",
				headers: {
					Origin: "https://app.example.com",
					"Access-Control-Request-Method": "PATCH",
					"Access-Control-Request-Headers": "Content-Type, Idempotency-Key",
				},
			},
			bindings(),
		);
		expect(response.status).toBe(204);
		expect(headerValues(response, "Access-Control-Allow-Methods")).toEqual(
			expect.arrayContaining(["get", "post", "patch", "put", "delete", "options"]),
		);
		expect(headerValues(response, "Access-Control-Allow-Headers")).toEqual(
			expect.arrayContaining(["content-type", "expo-origin", "idempotency-key"]),
		);
		expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://app.example.com");
		expect(response.headers.get("Access-Control-Allow-Credentials")).toBe("true");
		expect(headerValues(response, "Vary")).toContain("origin");
	});

	it("does not grant preflight access to an untrusted origin", async () => {
		const response = await createApp().request(
			"https://auth.example.com/api/not-implemented",
			{ method: "OPTIONS", headers: { Origin: "https://untrusted.example" } },
			bindings(),
		);
		expect(response.status).toBe(403);
		expect(response.headers.has("Access-Control-Allow-Origin")).toBe(false);
	});

	it("keeps trusted-origin checks for PATCH, PUT and DELETE", async () => {
		for (const method of ["PATCH", "PUT", "DELETE"]) {
			const deniedHeaders: Array<Record<string, string>> = [
				{},
				{ Origin: "https://untrusted.example" },
				{ Origin: "https://app.example.com", "Sec-Fetch-Site": "cross-site" },
			];
			for (const headers of deniedHeaders) {
				const response = await createApp().request(
					"https://auth.example.com/api/not-implemented",
					{ method, headers },
					bindings(),
				);
				expect(response.status).toBe(403);
			}
		}
	});

	it("classifies unexpected application errors as generic 500 without leaking details", async () => {
		const app = createApp();
		app.get("/api/test-unexpected", () => {
			throw new Error("private-database-and-health-detail");
		});
		const response = await app.request(
			"https://auth.example.com/api/test-unexpected",
			{},
			bindings(),
		);
		expect(response.status).toBe(500);
		expect(await response.json()).toEqual({
			error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." },
		});
		expect(response.headers.get("Cache-Control")).toBe("no-store");
	});

	it("preserves the configuration-unavailable response without leaking configuration", async () => {
		const app = createApp();
		app.get("/api/test-unavailable", () => {
			throw new AuthConfigurationError("private-configuration-detail");
		});
		const response = await app.request(
			"https://auth.example.com/api/test-unavailable",
			{},
			bindings(),
		);
		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({
			error: { code: "AUTH_UNAVAILABLE", message: "Authentication is temporarily unavailable." },
		});
	});
});
