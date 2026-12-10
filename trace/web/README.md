# Supply Trace web

Stage F1 foundation: Next.js App Router, Tailwind tokens, Demo banner, env check, and
Privy email/phone sign-in with a silently created embedded profile.

## Run

```sh
npm install
cp .env.example .env.local
# fill .env.local yourself; never commit it
npm run dev
```

## Checks

```sh
npm run typecheck
npm run lint
```

Privy calls phone login `sms` in its config, so user-facing copy says "phone".
