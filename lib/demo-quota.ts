import { createHmac, randomBytes } from "node:crypto";

export const DEMO_VISITOR_LIMIT = 3;
const VISITOR_WINDOW_SECONDS = 60 * 60;
const visitorKey = randomBytes(32);
const visitors = new Map<string, { count: number; expiresAt: number }>();

type DenialReason = "visitor" | "budget";

export class DemoQuotaError extends Error {
  readonly reason: DenialReason;

  constructor(reason: DenialReason) {
    super(reason === "visitor"
      ? "This demo allows three analyses per IP address per hour. Please try again later."
      : "The demo's API spending limit has been reached. Analysis is paused until the limit resets.");
    this.reason = reason;
  }

  get status() { return 429; }
  get retryAfter() { return this.reason === "visitor" ? String(VISITOR_WINDOW_SECONDS) : undefined; }
}

function visitorAddress(request: Request): string {
  if (process.env.VERCEL === "1" || process.env.DEMO_TRUST_PROXY_IP === "1") {
    return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "shared";
  }
  return "shared";
}

export function reserveDemoAnalysis(request: Request): void {
  // Each server instance maintains its own counter; this is a best-effort throttle.
  const ip = visitorAddress(request);
  const visitor = createHmac("sha256", visitorKey).update(ip).digest("hex");
  const now = Date.now();
  const previous = visitors.get(visitor);
  const current = previous && previous.expiresAt > now
    ? previous
    : { count: 0, expiresAt: now + VISITOR_WINDOW_SECONDS * 1000 };
  if (current.count >= DEMO_VISITOR_LIMIT) {
    console.info("demo_analysis_quota", { ip, decision: "denied", count: current.count });
    throw new DemoQuotaError("visitor");
  }
  visitors.set(visitor, { count: current.count + 1, expiresAt: current.expiresAt });
  console.info("demo_analysis_quota", { ip, decision: "allowed", count: current.count + 1 });
}
