import { describe, it, expect } from "vitest";
import { isAllowedRequest } from "@/lib/origin";

const post = (origin: string | null, host: string | null = "localhost:3200") => ({
  method: "POST",
  origin,
  host,
});

describe("isAllowedRequest", () => {
  it("always allows read methods", () => {
    expect(isAllowedRequest({ method: "GET", origin: "https://evil.example", host: "evil.example" })).toBe(true);
    expect(isAllowedRequest({ method: "HEAD", origin: null, host: null })).toBe(true);
  });

  it("allows loopback origins on writes", () => {
    expect(isAllowedRequest(post("http://localhost:3200"))).toBe(true);
    expect(isAllowedRequest(post("http://127.0.0.1:3200"))).toBe(true);
    expect(isAllowedRequest(post("http://[::1]:3200", "[::1]:3200"))).toBe(true);
  });

  it("allows writes with no Origin header (curl, scripts, same-origin fetch)", () => {
    expect(isAllowedRequest(post(null))).toBe(true);
  });

  it("rejects foreign origins (CSRF)", () => {
    expect(isAllowedRequest(post("https://evil.example"))).toBe(false);
    expect(isAllowedRequest(post("http://localhost.evil.example"))).toBe(false);
    expect(isAllowedRequest(post("not a url"))).toBe(false);
  });

  it("rejects non-loopback Host (DNS rebinding)", () => {
    expect(isAllowedRequest(post(null, "rebind.attacker.net:3200"))).toBe(false);
    expect(isAllowedRequest(post("http://localhost:3200", "rebind.attacker.net"))).toBe(false);
    expect(isAllowedRequest(post(null, null))).toBe(false);
  });
});
