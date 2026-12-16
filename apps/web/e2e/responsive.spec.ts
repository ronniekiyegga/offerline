import { expect, test, type Page } from "@playwright/test";

import { createUser, dateFromToday, seedApplication, signIn, type TestUser } from "./fixtures";

const WIDTHS = [390, 768, 1024, 1440, 1800] as const;

let user: TestUser;

test.beforeAll(async () => {
  user = await createUser("Alex Lee");
  const seed = [
    { company: "Lumen Grid", role: "Senior TypeScript Engineer", stage: "SAVED", workMode: "HYBRID", location: "London", nextStep: "Apply before the role closes", nextStepDueDate: dateFromToday(5) },
    { company: "Arden Analytics", role: "Data Platform Engineer", stage: "SAVED", workMode: "REMOTE", location: "UK" },
    { company: "Brightwell", role: "Product Engineer", stage: "APPLIED", workMode: "ONSITE", location: "London", nextStep: "Follow up with the recruiter", nextStepDueDate: dateFromToday(-3) },
    { company: "Quill & Co", role: "Frontend Engineer", stage: "SCREENING", workMode: "REMOTE", location: "UK", nextStep: "Submit take-home assignment", nextStepDueDate: dateFromToday(2) },
    { company: "Northwind Labs", role: "Full-Stack Engineer, Platform", stage: "INTERVIEWING", workMode: "HYBRID", location: "London", nextStep: "Prepare system design notes", nextStepDueDate: dateFromToday(0) },
    { company: "Meridian Pay", role: "Software Engineer II", stage: "OFFER", workMode: "HYBRID", location: "London", nextStep: "Review offer details and benefits", nextStepDueDate: dateFromToday(0), notes: "Keep communication concise and follow up after each conversation." },
  ];
  for (const app of seed) await seedApplication(user, app);
});

async function expectNoPageOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "the page itself must not scroll sideways").toBeLessThanOrEqual(0);
}

for (const width of WIDTHS) {
  test(`workspace layout at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await signIn(page, user);
    await expect(page.getByTestId("application-card")).toHaveCount(6);

    await expectNoPageOverflow(page);
    await page.screenshot({ animations: "disabled", path: testInfo.outputPath(`${width}-board.png`) });
    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(page.getByTestId("application-card").first()).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect.poll(() => page.locator('img[src^="/workspace/"]').evaluateAll((images) =>
      images.filter((image) => {
        const rect = image.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.left < innerWidth && rect.right > 0 && rect.top < innerHeight && rect.bottom > 0;
      })
        .filter((image) => !(image instanceof HTMLImageElement) || !image.complete || image.naturalWidth === 0).length,
    )).toBe(0);
    await page.screenshot({ animations: "disabled", path: testInfo.outputPath(`${width}-board-light.png`) });
    await page.getByRole("button", { name: "Switch to dark theme" }).click();

    await page.getByRole("button", { name: "List" }).click();
    await expect(page.getByTestId("application-row")).toHaveCount(6);
    await expectNoPageOverflow(page);
    await page.screenshot({ animations: "disabled", path: testInfo.outputPath(`${width}-list.png`) });

    await page.getByTestId("application-row").filter({ hasText: "Meridian Pay" }).click();
    const panel = page.getByRole("complementary", { name: "Application details" });
    await expect(panel.getByRole("heading", { name: "Software Engineer II" })).toBeVisible();
    const box = await panel.boundingBox();
    if (width < 1024) expect(box?.width).toBe(width);
    else expect(box?.width).toBe(420);
    await expectNoPageOverflow(page);
    await page.screenshot({ animations: "disabled", path: testInfo.outputPath(`${width}-detail.png`) });

    await panel.getByRole("button", { name: "Close details" }).click();
    if (width < 1024) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.getByRole("dialog", { name: "Menu" }).getByRole("button", { name: "Today" })).toBeVisible();
      await page.screenshot({ animations: "disabled", path: testInfo.outputPath(`${width}-menu.png`) });
      await page.keyboard.press("Escape");
    } else {
      await expect(page.getByRole("navigation", { name: "Workspace" })).toBeVisible();
    }

    await page.getByRole("button", { name: "Add", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "New application" });
    await expect(dialog).toBeVisible();
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox!.width).toBeLessThanOrEqual(width);
    await page.screenshot({ animations: "disabled", path: testInfo.outputPath(`${width}-new-application.png`) });
  });
}
