import "server-only";

import { configuredApiBaseUrl } from "@/lib/server/api-base-url";

import { requestApiHealth } from "./health-request";

export async function checkConfiguredApiHealth(): Promise<void> {
  await requestApiHealth(configuredApiBaseUrl());
}
