import { expect, test } from "@playwright/test";
import { createUser, signIn } from "./fixtures";

test("hero matches responsive layout and its links and preview controls work", async ({ page }, testInfo) => {
  await page.goto("/");
  const hero = page.locator('section[aria-labelledby="hero-title"]');
  await expect(hero.getByRole("link", { name: "Start tracking for free" })).toHaveAttribute("href", "/sign-up");
  await expect(hero.getByRole("link", { name: "View on GitHub" })).toHaveAttribute("href", "https://github.com/ronniekiyegga/offerline");
  for (const width of [2560, 1920, 1448, 1024, 768, 320, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect.poll(() => hero.locator('img').evaluateAll(images => images.filter(image => image.getBoundingClientRect().left < innerWidth && image.getBoundingClientRect().right > 0 && (!(image instanceof HTMLImageElement) || !image.complete || image.naturalWidth === 0)).length)).toBe(0);
    expect(await hero.evaluate(el => el.getBoundingClientRect().width)).toBe(width);
    expect(await hero.locator(':scope > div').evaluate(el => el.getBoundingClientRect().width)).toBe(width);
    const panel = hero.locator('#hero-product-preview').locator('../..');
    expect(await panel.evaluate(el => ({ left: el.getBoundingClientRect().left, width: el.getBoundingClientRect().width }))).toEqual({ left: 0, width });
    const previewBounds = await hero.locator('#hero-product-preview').evaluate(el => ({ left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right }));
    expect(previewBounds.left).toBeGreaterThanOrEqual(0);
    expect(previewBounds.right).toBeLessThanOrEqual(width);
    await hero.screenshot({ path: testInfo.outputPath(`hero-${width}.png`), animations: "disabled" });
  }
  await hero.getByRole("button", { name: "Open menu" }).click();
  await expect(hero.getByRole("link", { name: "Features", exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(hero.getByRole("button", { name: "Open menu" })).toHaveAttribute("aria-expanded", "false");
  await hero.getByRole("button", { name: "History", exact: true }).click();
  await expect(hero.getByRole("button", { name: "History", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(hero.locator('#hero-product-preview img')).toHaveAttribute('alt', /chronological record/);
  await hero.getByRole("button", { name: "Pipeline", exact: true }).click();
  await hero.getByRole("link", { name: "Start tracking for free" }).click();
  await expect(page.getByRole("heading", { name: "Create your workspace" })).toBeVisible();
});

test("dark sidebar selection and hover use the same Figma gradient", async ({ page }) => {
  const user = await createUser();
  await signIn(page, user);
  const nav = page.getByRole("navigation", { name: "Workspace" });
  const selected = nav.getByRole("button", { name: /^Pipeline/ });
  const gradient = await selected.evaluate(el => getComputedStyle(el).backgroundImage);
  expect(gradient).toContain("160.681deg");
  expect(gradient).toContain("20.338%");
  await nav.getByRole("button", { name: /^History/ }).hover();
  await expect(nav.getByRole("button", { name: /^History/ })).toHaveCSS("background-image", gradient);
  await expect(selected).toHaveCSS("border-left-color", "rgb(114, 0, 255)");
});
