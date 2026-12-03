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

Public analysis is enabled whenever `OPENAI_API_KEY` is configured. No external database is required. The route allows up to **3 analyses per IP address per hour** in server memory and logs each allowed or denied IP and request count to server logs. It reserves a request before calling the model, so failed or interrupted analyses still count.

This is a **best-effort throttle**, not a hard cost cap or reliable per-person limit: Vercel instances do not share memory and may restart, and client addresses can be shared or spoofed. On Vercel, the throttle uses the forwarded client IP; on another host, set `DEMO_TRUST_PROXY_IP=1` only when a trusted proxy replaces that header. Without a trusted client IP, visitors share one local bucket.

Each request can make at most two model calls, with caps on body size, idea length, candidate descriptions, generated tokens, and upstream call duration. For an optional monetary backstop, set a small [monthly hard spend limit on a dedicated OpenAI API key](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform). Spend alerts alone do not stop requests, and hard-limit enforcement can lag slightly.

## Checks

```bash
pnpm lint
pnpm build
```
