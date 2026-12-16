import { expect, test } from "@playwright/test";
import { createUser, seedApplication, signIn } from "./fixtures";

test("edits persist, cancellation discards edits, and failed deletes can be retried", async ({ page }) => {
  const user = await createUser();
  const { id } = await seedApplication(user, { company: "Core journey", role: "Engineer" });
  await signIn(page, user, `/app?app=${id}`);
  const panel = page.getByRole("complementary", { name: "Application details" });
  await panel.getByRole("button", { name: "Edit details" }).click();
  await panel.getByLabel("Company", { exact: true }).fill("Cancelled name");
  await panel.getByRole("button", { name: "Cancel", exact: true }).click();
  await panel.getByRole("button", { name: "Edit details" }).click();
  await expect(panel.getByLabel("Company", { exact: true })).toHaveValue("Core journey");
  await panel.getByLabel("Company", { exact: true }).fill("Updated company");
  await page.route(`**/api/applications/${id}`, route => route.request().method() === "PATCH" ? route.fulfill({ status: 503, json: { error: { message: "Temporary save failure" } } }) : route.continue());
  await panel.getByRole("button", { name: "Save", exact: true }).click();
  await expect(panel.getByRole("alert")).toContainText("Temporary save failure");
  await expect(panel.getByLabel("Company", { exact: true })).toHaveValue("Updated company");
  await page.unroute(`**/api/applications/${id}`);
  await panel.getByRole("button", { name: "Save", exact: true }).click();
  await expect(panel.getByLabel("Company", { exact: true })).toHaveCount(0);
  await page.reload();
  await expect(panel.getByRole("paragraph").filter({ hasText: /^Updated company$/ })).toBeVisible();
  await panel.getByRole("button", { name: "Delete application" }).click();
  let dialog = page.getByRole("dialog", { name: "Delete Updated company?" });
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "Delete application" }).click();
  dialog = page.getByRole("dialog", { name: "Delete Updated company?" });
  await page.route(`**/api/applications/${id}`, route => route.request().method() === "DELETE" ? route.fulfill({ status: 503, json: { error: { message: "Temporary delete failure" } } }) : route.continue());
  await dialog.getByRole("button", { name: "Delete application" }).click();
  await expect(page.getByText("Temporary delete failure")).toBeVisible();
  await expect(dialog).toBeVisible();
  await page.unroute(`**/api/applications/${id}`);
  await dialog.getByRole("button", { name: "Delete application" }).click();
  await expect(panel).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("Track your first application")).toBeVisible();
});

test("a failed drag preserves the saved stage and retry persists", async ({ page }) => {
  const user = await createUser();
  const { id } = await seedApplication(user, { company: "Failed drag", role: "Engineer", stage: "APPLIED" });
  await signIn(page, user);
  const applied = page.getByRole("listitem", { name: /^Applied,/ });
  const screening = page.getByRole("listitem", { name: /^Screening,/ });
  await page.route(`**/api/applications/${id}/stage`, route => route.fulfill({ status: 503, json: { error: { message: "Try the move again" } } }));
  await page.getByTestId("application-card").dragTo(screening);
  await expect(page.getByText("Try the move again")).toBeVisible();
  await expect(applied.getByTestId("application-card")).toHaveCount(1);
  await page.unroute(`**/api/applications/${id}/stage`);
  await page.getByTestId("application-card").dragTo(screening);
  await expect(screening.getByTestId("application-card")).toHaveCount(1);
  await page.reload();
  await expect(screening.getByTestId("application-card")).toHaveCount(1);
});

test("expired sessions redirect without accepting a mutation", async ({ page }) => {
  const user = await createUser();
  const { id } = await seedApplication(user, { company: "Session check", role: "Engineer" });
  await signIn(page, user, `/app?app=${id}`);
  await page.context().addCookies([{ name: "offerline_session", value: "expired-token", domain: "127.0.0.1", path: "/" }]);
  const response = await page.request.patch(`/api/applications/${id}`, { data: { company: "Should not save" } });
  expect(response.status()).toBe(401);
  await page.reload();
  await expect(page).toHaveURL(/sign-in/);
});
