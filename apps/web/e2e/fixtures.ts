import { expect, request, type Page } from "@playwright/test";

import { API_URL } from "../playwright.config";

export const PASSWORD = "correct-horse-battery-staple";

export type TestUser = { id: number; name: string; email: string; token: string };

export function dateFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

export async function createUser(name = "Alex Lee"): Promise<TestUser> {
  const api = await request.newContext({ baseURL: API_URL });
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const res = await api.post("/api/v1/auth/sign-up", { data: { name, email, password: PASSWORD } });
  expect(res.status(), await res.text()).toBe(201);
  const body = await res.json();
  await api.dispose();
  return { id: body.data.user.id, name, email, token: body.data.token };
}

export async function seedApplication(user: TestUser, data: Record<string, unknown>): Promise<{ id: number }> {
  const api = await request.newContext({ baseURL: API_URL, extraHTTPHeaders: { Authorization: `Bearer ${user.token}` } });
  const res = await api.post("/api/v1/applications", { data });
  expect(res.status(), await res.text()).toBe(201);
  const body = await res.json();
  await api.dispose();
  return { id: body.data.id };
}

export async function signIn(page: Page, user: TestUser, path = "/app"): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveURL((url) => url.pathname === "/sign-in");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL((url) => `${url.pathname}${url.search}` === path);
}
