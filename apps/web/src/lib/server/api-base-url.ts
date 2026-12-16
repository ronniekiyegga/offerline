import "server-only";

export function configuredApiBaseUrl(): URL {
  const rawUrl = process.env.OFFERLINE_API_BASE_URL?.trim();
  if (!rawUrl) {
    throw new Error("OFFERLINE_API_BASE_URL is not configured.");
  }

  const url = new URL(rawUrl);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("OFFERLINE_API_BASE_URL must use HTTP or HTTPS.");
  }
  return url;
}

export function configuredProxySecret(): string | undefined {
  const secret = process.env.WEB_PROXY_SECRET?.trim();
  if (process.env.NODE_ENV === "production" && (!secret || secret.length < 32)) {
    throw new Error("WEB_PROXY_SECRET must contain at least 32 characters in production.");
  }
  return secret;
}
