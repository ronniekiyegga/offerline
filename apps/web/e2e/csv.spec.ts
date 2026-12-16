import { expect, test } from "@playwright/test";
import { createUser, seedApplication, signIn } from "./fixtures";

async function openCsv(page: import("@playwright/test").Page, mode: "Import" | "Export") {
  if (await page.getByRole("button", { name: "Open menu" }).isVisible()) await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("menuitem", { name: `${mode} CSV` }).click();
  return page.getByRole("dialog", { name: `${mode} applications` });
}

test("CSV preview rejects invalid rows, retries failed saves and skips repeated imports", async ({ page }) => {
  const user = await createUser();
  await seedApplication(user, { company: "Existing", role: "Engineer" });
  await signIn(page, user);
  let dialog = await openCsv(page, "Import");
  await dialog.getByLabel("CSV file").setInputFiles({ name: "invalid.csv", mimeType: "text/csv", buffer: Buffer.from("company,role\nValid,Engineer\nInvalid,") });
  await expect(dialog.getByRole("status")).toHaveText("1 new · 0 duplicates · 1 invalid");
  await expect(dialog.getByRole("button", { name: "Import applications" })).toBeDisabled();
  const file = { name: "applications.csv", mimeType: "text/csv", buffer: Buffer.from('company,role,notes\nExisting,Engineer,unchanged\n"Acme, Inc",Designer,"notes, with commas"') };
  await dialog.getByLabel("CSV file").setInputFiles(file);
  await expect(dialog.getByRole("status")).toHaveText("1 new · 1 duplicates · 0 invalid");
  await page.route("**/api/applications/import", route => route.request().postDataJSON().commit ? route.fulfill({ status: 503, json: { error: { message: "Temporary import failure" } } }) : route.continue());
  await dialog.getByRole("button", { name: "Import applications" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Temporary import failure");
  await expect(dialog.getByRole("status")).toHaveText("1 new · 1 duplicates · 0 invalid");
  await page.unroute("**/api/applications/import");
  await dialog.getByRole("button", { name: "Import applications" }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("application-card")).toHaveCount(2);
  dialog = await openCsv(page, "Import");
  await dialog.getByLabel("CSV file").setInputFiles(file);
  await expect(dialog.getByRole("status")).toHaveText("0 new · 2 duplicates · 0 invalid");
  await expect(dialog.getByRole("button", { name: "Import applications" })).toBeDisabled();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  dialog = await openCsv(page, "Export");
  const downloadPromise = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^offerline-applications-.*\.csv$/);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk);
  const exported = Buffer.concat(chunks).toString("utf8");
  expect(exported).toContain('"Acme, Inc"');
  expect(exported).toContain('"notes, with commas"');
  expect(exported).not.toContain("unchanged");
});

test("CSV modal stays usable at mobile, tablet and desktop widths", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 900 });
  const user = await createUser();
  await signIn(page, user);
  const dialog = await openCsv(page, "Import");
  await dialog.getByLabel("CSV file").setInputFiles({ name: "sample.csv", mimeType: "text/csv", buffer: Buffer.from("company,role\nResponsive import,Engineer") });
  await expect(dialog.getByRole("status")).toHaveText("1 new · 0 duplicates · 0 invalid");
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(dialog.getByRole("button", { name: "Import applications" })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`csv-${width}.png`), animations: "disabled" });
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId("application-card")).toHaveCount(0);
});
