import { createHmac } from "node:crypto";

export const DEMO_TOTAL_LIMIT = 25;
export const DEMO_VISITOR_LIMIT = 3;
const VISITOR_WINDOW_SECONDS = 24 * 60 * 60;
const KEY_PREFIX = "studio-demo-eib:analysis:v1";

type DenialReason = "visitor" | "total" | "unavailable";

export class DemoQuotaError extends Error {
  readonly reason: DenialReason;

  constructor(reason: DenialReason) {
    super(reason === "visitor"
      ? "This demo allows three analyses per visitor every 24 hours. Please try again later."
      : reason === "total"
        ? "The demo's total analysis allowance has been used."
        : "Analysis is unavailable while the demo usage limit is being configured.");
    this.reason = reason;
  }

  get status() { return this.reason === "unavailable" ? 503 : 429; }
  get retryAfter() { return this.reason === "visitor" ? String(VISITOR_WINDOW_SECONDS) : undefined; }
}

// The script checks both counters and reserves one request in a single Redis operation.
const RESERVE_SCRIPT = `
local total = tonumber(redis.call('GET', KEYS[1]) or '0')
local visitor = tonumber(redis.call('GET', KEYS[2]) or '0')
if total >= tonumber(ARGV[1]) then return 2 end
if visitor >= tonumber(ARGV[2]) then return 1 end
redis.call('INCR', KEYS[1])
redis.call('INCR', KEYS[2])
if visitor == 0 then redis.call('EXPIRE', KEYS[2], tonumber(ARGV[3])) end
return 0
`;

let localTotal = 0;
const localVisitors = new Map<string, { count: number; expiresAt: number }>();

function visitorAddress(request: Request): string {
  // Only use forwarded addresses when a configured hosting proxy is expected to supply them.
  if (process.env.VERCEL === "1" || process.env.DEMO_TRUST_PROXY_IP === "1") {
    return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "shared";
  }
  return "shared";
}

function reserveLocally(visitor: string) {
  const now = Date.now();
  const previous = localVisitors.get(visitor);
  const current = previous && previous.expiresAt > now ? previous : { count: 0, expiresAt: now + VISITOR_WINDOW_SECONDS * 1000 };
  if (localTotal >= DEMO_TOTAL_LIMIT) throw new DemoQuotaError("total");
  if (current.count >= DEMO_VISITOR_LIMIT) throw new DemoQuotaError("visitor");
  localTotal += 1;
  localVisitors.set(visitor, { count: current.count + 1, expiresAt: current.expiresAt });
}

export async function reserveDemoAnalysis(request: Request): Promise<void> {
  const restUrl = process.env.UPSTASH_REDIS_REST_URL;
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const secret = process.env.DEMO_QUOTA_SECRET;
  const address = visitorAddress(request);

  if (!restUrl || !restToken || !secret) {
    if (process.env.NODE_ENV === "development") return reserveLocally(address);
    throw new DemoQuotaError("unavailable");
  }

  const visitorId = createHmac("sha256", secret).update(address).digest("hex");
  const response = await fetch(restUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${restToken}`, "Content-Type": "application/json" },
    body: JSON.stringify([
      "EVAL", RESERVE_SCRIPT, 2,
      `${KEY_PREFIX}:total`, `${KEY_PREFIX}:visitor:${visitorId}`,
      DEMO_TOTAL_LIMIT, DEMO_VISITOR_LIMIT, VISITOR_WINDOW_SECONDS,
    ]),
    signal: AbortSignal.timeout(3000),
    cache: "no-store",
  }).catch(() => { throw new DemoQuotaError("unavailable"); });
  if (!response.ok) throw new DemoQuotaError("unavailable");
  const payload = await response.json() as { result?: number; error?: string };
  if (payload.result === 0) return;
  if (payload.result === 1) throw new DemoQuotaError("visitor");
  if (payload.result === 2) throw new DemoQuotaError("total");
  throw new DemoQuotaError("unavailable");
}
