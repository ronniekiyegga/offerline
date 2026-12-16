import { describe, expect, it } from "vitest";

import { clientIpHeaders } from "../src/lib/server/client-ip-headers";

const SECRET = "test-web-proxy-secret-that-is-32-characters";

describe("clientIpHeaders", () => {
  it("forwards the first address with the shared secret", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(clientIpHeaders(headers, SECRET)).toEqual({
      "X-Offerline-Client-IP": "203.0.113.7",
      "X-Offerline-Proxy-Secret": SECRET,
    });
  });

  it("sends nothing without an address or a secret", () => {
    expect(clientIpHeaders(new Headers(), SECRET)).toEqual({});
    expect(clientIpHeaders(new Headers({ "x-forwarded-for": "203.0.113.7" }), undefined)).toEqual({});
  });
});
