# EIB Explorer

A learning tool built by [Project 3rd Rock](https://www.project3rdrock.com/) for the [Terra Studio Intensive](https://studio.terra.do/intensive). It uses a bundled EIB project dataset to practice data exploration and to question an indicative AI-generated analysis. It is not an EIB service or financing advice.

## Run locally

```bash
pnpm install
cp -n .env.example .env.local
pnpm dev
```

Add your OpenAI API key to `.env.local`. The file is ignored by Git. The app uses the key only in the server-side analysis route. If `.env.local` already exists, keep it and add only the missing variables.

## Public demo limits

The analysis route reserves a request **before** calling the model. It allows **3 analyses per visitor per rolling 24 hours** and **25 analyses total** for this demo. Both counters are checked and incremented atomically in a shared Redis store. A failed or interrupted analysis still uses one allowance; this keeps the spending bound conservative. The lifetime total can be reset by changing the quota key prefix in `lib/demo-quota.ts` after reviewing usage.

In development, the app uses an in-memory quota for convenience. It resets when the server restarts and is **not** a durable public limit. Production analysis fails closed with HTTP 503 unless `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `DEMO_QUOTA_SECRET` are configured. Create a long random secret, for example with `openssl rand -hex 32`. The secret hashes visitor addresses before they become Redis keys. On Vercel, the app uses the forwarded client IP; on another host, set `DEMO_TRUST_PROXY_IP=1` only when a trusted proxy replaces that header. Without a trusted client IP, visitors share one daily bucket, while the total cap still applies.

Each request can make at most two model calls. The route caps the request body, idea length, candidate descriptions, generated tokens, and upstream call duration. Model usage within the 25 allowed requests can still vary, so this is a hard **request cap**, not an exact dollar cap. For a monetary backstop, give this demo its own OpenAI project or API key and enable **Enforce a hard limit** in its [Limits settings](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform). OpenAI notes that recorded spend may slightly exceed the configured amount while enforcement takes effect.

## Checks

```bash
pnpm lint
pnpm build
```
