import { expect, test } from "@playwright/test";

import { createUser, seedApplication, signIn } from "./fixtures";

test("theme persists and filtering uses the existing application snapshot", async ({ page }) => {
  const user = await createUser();
  await seedApplication(user, { company: "Dashboard check", role: "Engineer", stage: "SAVED" });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  let requests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/applications" && request.method() === "GET") requests += 1;
  });
  await signIn(page, user);
  await expect(page.getByTestId("application-card")).toHaveCount(1);
  expect(requests).toBe(1);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "Saved", exact: true }).click();
  await page.getByRole("menuitemcheckbox", { name: "Needs a step", exact: true }).click();
  await page.getByRole("menuitem", { name: "Clear filters" }).click();
  await expect(page).toHaveURL((url) => !url.searchParams.has("stage") && !url.searchParams.has("flag"));
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("application-card")).toHaveCount(1);
  expect(requests).toBe(1);
  await page.reload();
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("loading and failed data do not fabricate counts, and retry recovers", async ({ page }) => {
  const user = await createUser();
  await seedApplication(user, { company: "Recovery check", role: "Engineer", stage: "APPLIED" });
  let release: () => void = () => {};
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/applications", async (route) => {
    await pending;
    await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "API_UNAVAILABLE", message: "Service unavailable" } }) });
  });
  await signIn(page, user);
  await expect(page.getByText("Loading applications")).toBeVisible();
  await expect(page.getByText("0 active · 0 offer")).toHaveCount(0);
  release();
  await expect(page.getByRole("alert").filter({ hasText: "Your applications couldn’t be loaded" })).toContainText("Service unavailable");
  await expect(page.getByText("0 active · 0 offer")).toHaveCount(0);
  await page.unroute("**/api/applications");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("application-card")).toHaveCount(1);
});


test("dragging persists a stage change and requires a reason to move back", async ({ page }) => {
  const user = await createUser();
  await seedApplication(user, { company: "Drag check", role: "Engineer", stage: "APPLIED" });
  await signIn(page, user);
  const card = page.getByTestId("application-card");
  const screening = page.getByRole("listitem", { name: /^Screening,/ });
  await card.dragTo(screening);
  await expect(screening.getByTestId("application-card")).toHaveCount(1);
  await page.reload();
  await expect(screening.getByTestId("application-card")).toHaveCount(1);
  await card.dragTo(page.getByRole("listitem", { name: /^Applied,/ }));
  const dialog = page.getByRole("dialog", { name: "Move Drag check back to Applied?" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Move to Applied" })).toBeDisabled();
  await dialog.getByLabel(/Reason/).fill("Recruiter rescheduled the screening");
  await dialog.getByRole("button", { name: "Move to Applied" }).click();
  await expect(page.getByRole("listitem", { name: "Applied, 1 application" }).getByTestId("application-card")).toHaveCount(1);
});
