export function clientIpHeaders(
  requestHeaders: Headers,
  proxySecret: string | undefined,
): Record<string, string> {
  const clientIp = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!proxySecret || !clientIp) return {};
  return {
    "X-Offerline-Client-IP": clientIp,
    "X-Offerline-Proxy-Secret": proxySecret,
  };
}
