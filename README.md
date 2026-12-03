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

No external database is required. Before enabling public analysis, set a small **monthly hard spend limit** on the demo's OpenAI API key in the [API key settings](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform). Use a key dedicated to this demo if the current key is shared with other work. A project-level enforced hard limit is another option if the project is dedicated to this demo. Spend alerts alone do not stop requests, and enforcement can lag enough for recorded spending to slightly exceed the limit.

Once the spend limit is enforced, set `DEMO_ANALYSIS_ENABLED=1` for Production in Vercel and redeploy. Until then, production analysis returns HTTP 503. This flag is an explicit reminder to verify the provider-side cap; the app cannot inspect the key's limit. Each request can make at most two model calls, with caps on body size, idea length, candidate descriptions, generated tokens, and upstream call duration.

The route also reserves up to **3 analyses per visitor per 24 hours** in server memory. This is a best-effort throttle: Vercel instances do not share memory and may restart, so it is not a reliable per-visitor or total request limit. The OpenAI key's enforced spend limit is the cost backstop. On Vercel, the throttle uses the forwarded client IP; on another host, set `DEMO_TRUST_PROXY_IP=1` only when a trusted proxy replaces that header. Without a trusted client IP, visitors share one local bucket.

## Checks

```bash
pnpm lint
pnpm build
```
