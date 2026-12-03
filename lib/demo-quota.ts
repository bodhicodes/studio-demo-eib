import { createHmac, randomBytes } from "node:crypto";

export const DEMO_VISITOR_LIMIT = 3;
const VISITOR_WINDOW_SECONDS = 24 * 60 * 60;
const visitorKey = randomBytes(32);
const visitors = new Map<string, { count: number; expiresAt: number }>();

type DenialReason = "visitor" | "budget" | "unavailable";

export class DemoQuotaError extends Error {
  readonly reason: DenialReason;

  constructor(reason: DenialReason) {
    super(reason === "visitor"
      ? "This visitor has reached the demo's temporary analysis allowance. Please try again later."
      : reason === "budget"
        ? "The demo's API spending limit has been reached. Analysis is paused until the limit resets."
        : "Analysis is paused until a spending limit is configured for the demo API key.");
    this.reason = reason;
  }

  get status() { return this.reason === "unavailable" ? 503 : 429; }
  get retryAfter() { return this.reason === "visitor" ? String(VISITOR_WINDOW_SECONDS) : undefined; }
}

function visitorAddress(request: Request): string {
  if (process.env.VERCEL === "1" || process.env.DEMO_TRUST_PROXY_IP === "1") {
    return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "shared";
  }
  return "shared";
}

export function reserveDemoAnalysis(request: Request): void {
  // Public use stays disabled until the API key has its own enforced spend cap.
  if (process.env.NODE_ENV !== "development" && process.env.DEMO_ANALYSIS_ENABLED !== "1") {
    throw new DemoQuotaError("unavailable");
  }

  // This throttle is per server instance, so the provider's key-level cap is the cost backstop.
  const visitor = createHmac("sha256", visitorKey).update(visitorAddress(request)).digest("hex");
  const now = Date.now();
  const previous = visitors.get(visitor);
  const current = previous && previous.expiresAt > now
    ? previous
    : { count: 0, expiresAt: now + VISITOR_WINDOW_SECONDS * 1000 };
  if (current.count >= DEMO_VISITOR_LIMIT) throw new DemoQuotaError("visitor");
  visitors.set(visitor, { count: current.count + 1, expiresAt: current.expiresAt });
}
