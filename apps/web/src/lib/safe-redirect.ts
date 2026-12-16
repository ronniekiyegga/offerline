const DEFAULT_PATH = "/app";
const PLACEHOLDER_ORIGIN = "https://offerline.invalid";

export function safeRedirectPath(raw: string | null): string {
  if (!raw?.startsWith("/")) return DEFAULT_PATH;
  let url: URL;
  try {
    url = new URL(raw, PLACEHOLDER_ORIGIN);
  } catch {
    return DEFAULT_PATH;
  }
  if (url.origin !== PLACEHOLDER_ORIGIN || url.pathname.startsWith("//")) return DEFAULT_PATH;
  return `${url.pathname}${url.search}${url.hash}`;
}
