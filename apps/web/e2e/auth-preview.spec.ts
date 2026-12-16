import { expect, test } from "@playwright/test";

test("registration previews name and email locally, including edits and clearing", async ({ page }, testInfo) => {
  const writes: string[] = [];
  page.on("request", request => { if (request.method() !== "GET" && request.url().includes("/api/")) writes.push(request.url()); });
  await page.goto("/sign-up");
  await expect(page.getByTestId("preview-name")).toHaveText("Your name");
  await page.getByLabel("Name", { exact: true }).fill("Ronnie Kiyegga");
  await page.getByLabel("Email", { exact: true }).fill("ronnie@example.com");
  await expect(page.getByTestId("preview-name")).toHaveText("Ronnie Kiyegga");
  await expect(page.getByTestId("preview-email")).toHaveText("ronnie@example.com");
  await page.getByLabel("Password").fill("eight123");
  for (const width of [390, 768, 1448]) {
    await page.setViewportSize({ width, height: width === 1448 ? 1074 : 900 });
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.locator('img').evaluateAll(images => images.filter(image => image.getBoundingClientRect().left < innerWidth && (!(image instanceof HTMLImageElement) || !image.complete || image.naturalWidth === 0)).length)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("heading", { name: "Create your workspace" }).click();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({ path: testInfo.outputPath(`signup-${width}.png`), fullPage: true, animations: "disabled" });
  }
  await page.getByLabel("Name", { exact: true }).fill("New name");
  await expect(page.getByTestId("preview-name")).toHaveText("New name");
  await page.getByLabel("Name", { exact: true }).fill("");
  await page.getByLabel("Email", { exact: true }).fill("");
  await expect(page.getByTestId("preview-name")).toHaveText("Your name");
  await expect(page.getByTestId("preview-email")).toHaveText("you@example.com");
  expect(writes).toEqual([]);
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByLabel("Name", { exact: true })).toHaveCount(0);
  await page.getByLabel("Email", { exact: true }).fill("login@example.com");
  await expect(page.getByTestId("preview-email")).toHaveText("login@example.com");
  await page.screenshot({ path: testInfo.outputPath("signin-desktop.png"), animations: "disabled" });
});

test("redesigned registration keeps eight-character validation and creates a real session", async ({ page }) => {
  await page.goto("/sign-up");
  await page.getByLabel("Name", { exact: true }).fill("Preview Test");
  await page.getByLabel("Email", { exact: true }).fill(`preview-${crypto.randomUUID()}@example.com`);
  await page.getByLabel("Password").fill("seven12");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Use at least 8 characters.", { exact: true })).toBeVisible();
  await page.getByLabel("Password").fill("eight123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Pipeline", exact: true })).toBeVisible();
  await expect(page.getByText("Preview Test", { exact: true })).toBeVisible();
});
