import { expect, test } from "@playwright/test";

import { PASSWORD, createUser, seedApplication, signIn } from "./fixtures";

test("signed-out visitors are sent to sign in, then back to where they were going", async ({ page }) => {
  const user = await createUser();
  await page.goto("/app?view=closed");
  await expect(page).toHaveURL((url) => url.pathname === "/sign-in" && url.searchParams.get("next") === "/app?view=closed");

  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/app" && url.searchParams.get("view") === "closed");
  await expect(page.getByRole("heading", { name: "Closed", level: 1 })).toBeVisible();
});

test("a wrong password shows an error and does not sign in", async ({ page }) => {
  const user = await createUser();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === "/sign-in");
});

test("one candidate cannot see or change another candidate's application", async ({ page }) => {
  const owner = await createUser("Owner");
  const other = await createUser("Other");
  const { id } = await seedApplication(owner, { company: "Meridian Pay", role: "Software Engineer II", notes: "Private salary notes" });

  await signIn(page, other);
  await expect(page.getByText("Track your first application")).toBeVisible();
  await expect(page.getByText("Meridian Pay")).toHaveCount(0);

  await page.goto(`/app?app=${id}`);
  const panel = page.getByRole("complementary", { name: "Application details" });
  await expect(panel.getByText("This application isn’t available")).toBeVisible();
  await expect(page.getByText("Private salary notes")).toHaveCount(0);

  const read = await page.request.get(`/api/applications/${id}`);
  expect(read.status()).toBe(404);
  const write = await page.request.post(`/api/applications/${id}/stage`, { data: { stage: "OFFER" } });
  expect(write.status()).toBe(404);
  const remove = await page.request.delete(`/api/applications/${id}`);
  expect(remove.status()).toBe(404);
});

test("requests without a session are rejected, and signing out ends the session", async ({ page }) => {
  const anonymous = await page.request.get("/api/applications");
  expect(anonymous.status()).toBe(401);

  const user = await createUser();
  await signIn(page, user);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/sign-in");

  const after = await page.request.get("/api/applications");
  expect(after.status()).toBe(401);
  await page.goto("/app");
  await expect(page).toHaveURL((url) => url.pathname === "/sign-in");
});
