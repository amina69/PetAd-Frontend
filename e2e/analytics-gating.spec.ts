import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

/**
 * The consent gate, asserted at the network boundary.
 *
 * This is the acceptance criterion of issue #802: no analytics or
 * error-tracking calls before an opt-in, and withdrawal stops them at once.
 *
 * `VITE_ENABLE_ANALYTICS` is set for the E2E dev server (see
 * playwright.config.ts), so analytics is genuinely built in and what is under
 * test here is consent — not the build flag. With the flag off these
 * assertions would pass for the wrong reason.
 *
 * Runs as a guest with empty storage, so no consent decision exists.
 */
test.use({ storageState: { cookies: [], origins: [] } });

/** Collects every analytics delivery, by request and by beacon. */
async function watchAnalytics(page: Page): Promise<() => Promise<string[]>> {
  const requests: string[] = [];

  page.on("request", (request) => {
    const { pathname, hostname } = new URL(request.url());
    // The dev server serves source modules (e.g. /src/lib/analytics.ts); those
    // are not deliveries. A delivery is a POST or beacon to the endpoint.
    const isModule = /^\/(src|node_modules|@vite|@id|@fs)\//.test(pathname);
    if (!isModule && (hostname.endsWith("analytics.e2e.invalid") || /\/(events|errors|timings)$/.test(pathname))) {
      requests.push(request.url());
    }
  });

  // Beacons bypass page.on('request') in some browsers, so spy on the API too.
  await page.addInitScript(() => {
    (window as unknown as { __beacons: string[] }).__beacons = [];
    navigator.sendBeacon = (url: string | URL) => {
      (window as unknown as { __beacons: string[] }).__beacons.push(String(url));
      return true;
    };
  });

  return async () => [
    ...requests,
    ...(await page.evaluate(() => (window as unknown as { __beacons: string[] }).__beacons)),
  ];
}

/** Drives every analytics sink from inside the page. */
async function emitEverything(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const analytics = await import("/src/lib/analytics.ts");
    analytics.trackEvent("page_view", { route: "/home" });
    analytics.trackTiming("custom_timing", 120);
    analytics.reportError(new Error("e2e probe"));
  });
  await page.waitForTimeout(250);
}

test.describe("Analytics consent gate", () => {
  test("sends nothing before the visitor has opted in", async ({ page }) => {
    const collected = await watchAnalytics(page);

    await page.goto("/home");
    await expect(page.getByRole("heading", { name: "WELCOME PET LOVER!" })).toBeVisible();
    await page.goto("/listings");
    await page.waitForLoadState("networkidle");

    // Browsing alone must not send anything...
    expect(await collected()).toEqual([]);

    // ...and neither must an explicit attempt to use the sinks.
    await emitEverything(page);
    expect(await collected()).toEqual([]);
  });

  test("asks for consent, and sends nothing after a refusal", async ({ page }) => {
    const collected = await watchAnalytics(page);

    await page.goto("/home");
    await expect(page.getByTestId("consent-banner")).toBeVisible();

    await page.getByTestId("consent-banner-reject").click();
    await expect(page.getByTestId("consent-banner")).toBeHidden();

    await emitEverything(page);
    expect(await collected()).toEqual([]);
  });

  test("sends only once consent is given, and stops the moment it is withdrawn", async ({ page }) => {
    const collected = await watchAnalytics(page);

    await page.goto("/home");
    await expect(page.getByTestId("consent-banner")).toBeVisible();

    // Nothing before the choice.
    await emitEverything(page);
    expect(await collected()).toEqual([]);

    await page.getByTestId("consent-banner-accept").click();
    await expect(page.getByTestId("consent-banner")).toBeHidden();

    await emitEverything(page);
    expect((await collected()).length).toBeGreaterThan(0);

    // Withdraw from the footer, then prove it stops without a reload.
    const before = (await collected()).length;
    await page.evaluate(async () => {
      const consent = await import("/src/lib/consent.ts");
      consent.rejectAll();
    });

    await emitEverything(page);
    expect((await collected()).length).toBe(before);
  });

  test("offers withdrawal from the footer after a decision", async ({ page }) => {
    await page.goto("/home");
    await page.getByTestId("consent-banner-accept").click();

    await page.getByTestId("manage-cookies").first().scrollIntoViewIfNeeded();
    await page.getByTestId("manage-cookies").first().click();

    await expect(page.getByTestId("consent-dialog")).toBeVisible();
    await expect(page.getByTestId("consent-toggle-analytics")).toBeChecked();

    await page.getByTestId("consent-reject-all").click();
    await expect(page.getByTestId("consent-dialog")).toBeHidden();

    // The decision is persisted, not just applied in memory.
    const stored = await page.evaluate(() => localStorage.getItem("petad.consent"));
    expect(JSON.parse(stored ?? "{}").choices.analytics).toBe(false);
  });
});
