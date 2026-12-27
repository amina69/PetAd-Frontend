import { expect, test } from "@playwright/test";

test.use({ storageState: { cookies: [], origins: [] } });

test.describe("pet discovery", () => {
  test("filters, saves, and reruns a search from the saved-search list", async ({ page }) => {
    await page.goto("/home");

    await page.getByLabel("Filter by location").fill("Ikeja");
    await page.getByLabel("Category: All").click();
    await page.getByRole("button", { name: "Dog", exact: true }).click();

    await expect(page).toHaveURL(/location=Ikeja/);
    await expect(page).toHaveURL(/category=dog/);
    await expect(page.getByText("2 pets")).toBeVisible();

    await page.getByRole("button", { name: "Save search" }).click();
    await page.getByLabel("Saved search name").fill("Ikeja dogs");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status")).toHaveText("Search saved.");

    await page.getByRole("link", { name: "View saved searches" }).click();
    await expect(page).toHaveURL(/\/saved-searches$/);
    await expect(page.getByText("Ikeja dogs")).toBeVisible();

    await page.getByRole("link", { name: "Run" }).click();
    await expect(page).toHaveURL(/\/home\?.*location=Ikeja.*category=dog/);
    await expect(page.getByLabel("Filter by location")).toHaveValue("Ikeja");
    await expect(page.getByRole("button", { name: "Category: Dog" })).toBeVisible();
  });
});
