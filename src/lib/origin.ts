// JobHQ is a localhost-only, single-user app with no auth. The remaining web
// attack surface is a malicious page in the user's browser firing cross-origin
// requests at localhost:3200 (CSRF) or a DNS-rebinding host reaching the same
// port. Both are cut off by requiring loopback Origin/Host on state-changing
// API requests. Pure function so it's unit-testable.

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function isLoopbackHost(host: string | null): boolean {
  if (!host) return false;
  // host may include a port; IPv6 hosts are bracketed ([::1]:3200).
  const name = host.startsWith("[")
    ? host.slice(0, host.indexOf("]") + 1)
    : host.split(":")[0];
  return name === "localhost" || name === "127.0.0.1" || name === "[::1]";
}

export function isAllowedRequest(input: {
  method: string;
  origin: string | null;
  host: string | null;
}): boolean {
  if (SAFE_METHODS.has(input.method.toUpperCase())) return true;
  // Reject DNS-rebinding: the browser sends the attacker's hostname as Host.
  if (!isLoopbackHost(input.host)) return false;
  // Same-origin browser requests and non-browser clients (curl, scripts) send
  // either a loopback Origin or none at all. A foreign Origin is a CSRF attempt.
  if (input.origin !== null) {
    let originHost: string;
    try {
      originHost = new URL(input.origin).host;
    } catch {
      return false;
    }
    if (!isLoopbackHost(originHost)) return false;
  }
  return true;
}
