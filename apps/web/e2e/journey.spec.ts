import { expect, test } from "@playwright/test";

import { createUser, dateFromToday, seedApplication, signIn } from "./fixtures";

test("sign in, create an application, change its stage, add a next action, and keep it all after a reload", async ({ page }) => {
  const user = await createUser();
  await signIn(page, user);

  await expect(page.getByRole("heading", { name: "Pipeline", level: 1 })).toBeVisible();
  await expect(page.getByText("Track your first application")).toBeVisible();

  await page.getByRole("button", { name: "Add application" }).click();
  const dialog = page.getByRole("dialog", { name: "New application" });
  await dialog.getByLabel("Company").fill("Northwind Labs");
  await dialog.getByLabel("Role title").fill("Full-Stack Engineer, Platform");
  await dialog.getByLabel("Job link").fill("https://example.com/jobs/platform");
  await dialog.getByLabel("Location").fill("London");
  await dialog.getByText("Applied", { exact: true }).click();
  await dialog.getByRole("button", { name: "Add application" }).click();
  await expect(page.getByText("Application added")).toBeVisible();

  const panel = page.getByRole("complementary", { name: "Application details" });
  await expect(panel.getByRole("heading", { name: "Full-Stack Engineer, Platform" })).toBeVisible();
  await expect(panel.getByText("Applied", { exact: true }).first()).toBeVisible();

  await panel.getByRole("button", { name: "Move to stage" }).click();
  await page.getByRole("menuitem", { name: "Screening" }).click();
  await expect(page.getByText("Moved to Screening")).toBeVisible();
  await expect(panel.getByText("Stage changed: Applied → Screening")).toBeVisible();

  const due = dateFromToday(2);
  await panel.getByRole("button", { name: "Add next step" }).click();
  await panel.getByLabel("What happens next").fill("Submit take-home assignment");
  await panel.getByLabel("Due date").fill(due);
  await panel.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Next step saved")).toBeVisible();

  await page.reload();
  await expect(panel.getByRole("heading", { name: "Full-Stack Engineer, Platform" })).toBeVisible();
  await expect(panel.getByText("Submit take-home assignment", { exact: true })).toBeVisible();
  await expect(panel.getByText("Stage changed: Applied → Screening")).toBeVisible();
  await expect(panel.getByText("Next step set: Submit take-home assignment")).toBeVisible();

  const screening = page.getByRole("listitem", { name: "Screening, 1 application" });
  await expect(screening.getByRole("button", { name: "Northwind Labs, Full-Stack Engineer, Platform" })).toBeVisible();
  await expect(screening.getByText("Submit take-home assignment")).toBeVisible();
});

test("moving back needs a reason, and the reason is kept in history", async ({ page }) => {
  const user = await createUser();
  await signIn(page, user);

  await page.getByRole("button", { name: "Add application" }).click();
  const dialog = page.getByRole("dialog", { name: "New application" });
  await dialog.getByLabel("Company").fill("Quill & Co");
  await dialog.getByLabel("Role title").fill("Frontend Engineer");
  await dialog.getByText("Screening", { exact: true }).click();
  await dialog.getByRole("button", { name: "Add application" }).click();

  const panel = page.getByRole("complementary", { name: "Application details" });
  await panel.getByRole("button", { name: "Move to stage" }).click();
  await page.getByRole("menuitem", { name: "Applied" }).click();

  const move = page.getByRole("dialog", { name: "Move Quill & Co back to Applied?" });
  const confirm = move.getByRole("button", { name: "Move to Applied" });
  await expect(confirm).toBeDisabled();
  await move.getByLabel("Reason").fill("Take-home was cancelled. The recruiter is rescheduling.");
  await confirm.click();

  await expect(panel.getByText("Stage changed: Screening → Applied")).toBeVisible();
  await page.reload();
  await expect(panel.getByText("Reason: Take-home was cancelled. The recruiter is rescheduling.")).toBeVisible();
});

test("marks a next step done and filters, searches and sorts the pipeline", async ({ page }) => {
  const user = await createUser();
  await seedApplication(user, { company: "Brightwell", role: "Product Engineer", stage: "APPLIED", nextStep: "Follow up with the recruiter", nextStepDueDate: dateFromToday(-3) });
  await seedApplication(user, { company: "Lumen Grid", role: "Senior TypeScript Engineer", stage: "SAVED", nextStep: "Apply before the role closes", nextStepDueDate: dateFromToday(4) });
  await seedApplication(user, { company: "Arden Analytics", role: "Data Platform Engineer", stage: "SAVED" });
  await signIn(page, user);

  await expect(page.getByText("1 next step overdue")).toBeVisible();

  await page.getByRole("searchbox", { name: "Search applications" }).fill("lumen");
  await expect(page).toHaveURL((url) => url.searchParams.get("q") === "lumen");
  await expect(page.getByTestId("application-card")).toHaveCount(1);
  await page.getByRole("searchbox", { name: "Search applications" }).fill("");
  await expect(page.getByTestId("application-card")).toHaveCount(3);

  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Needs a step" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("application-card")).toHaveCount(1);
  await expect(page.getByTestId("application-card")).toContainText("Arden Analytics");
  await page.reload();
  await expect(page.getByTestId("application-card")).toHaveCount(1);

  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("menuitem", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: "List" }).click();
  await page.getByRole("button", { name: "Sort:" }).click();
  await page.getByRole("menuitemradio", { name: "Company A–Z" }).click();
  await expect(page.getByTestId("application-row").first()).toContainText("Arden Analytics");

  await page.getByRole("button", { name: "Today" }).click();
  await expect(page.getByRole("heading", { name: "Overdue" })).toBeVisible();
  await page.getByTestId("application-row").filter({ hasText: "Brightwell" }).click();
  const panel = page.getByRole("complementary", { name: "Application details" });
  await panel.getByRole("button", { name: "Mark done" }).click();
  await expect(page.getByText("Next step done", { exact: true })).toBeVisible();
  await expect(page.getByText("Nothing due today")).toBeVisible();
});
