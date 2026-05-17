# Signals Trading Web

A Next.js web app that ports the Telegram-based signals trading bot to the browser. Token scanner, DexScreener signal feed, multi-chain wallet management, and buy/sell execution — all behind email/password auth.

## Stack

- Next.js 16 (App Router, TypeScript)
- Prisma 6 + PostgreSQL
- NextAuth v5 (Credentials provider, JWT sessions)
- Tailwind v4
- socket.io-client (Chainworks)
- viem + @solana/web3.js (signing)

## First-time setup

```bash
# 1. Start Postgres (Docker Desktop must be running)
docker compose up -d postgres

# 2. Configure env
cp .env.example .env
# Fill in:
#   AUTH_SECRET (run: openssl rand -base64 32)
#   WALLET_ENCRYPTION_KEY (long random string, do NOT lose this)
#   CHAINWORKS_API_URL and CHAINWORKS_API_AUTH_TOKEN (your Chainworks creds)

# 3. Migrate + seed
npx prisma migrate dev --name init
npx prisma db seed

# 4. Run
npm run dev
```

Open http://localhost:3000 — you'll be redirected to `/login` on first visit; click "Create one" to sign up.

## Feature map

- `/scan` — paste a token address, see price / mcap / liquidity / taxes / warnings. Backed by Chainworks `/evm/token/report` and `/svm/token/report`.
- `/signals` — subscribe to DEXPAID / DEXADS / DEXBOOST / CTO signals with per-type filters. Background monitor polls DexScreener and pushes matches over Server-Sent Events.
- `/wallets` — generate or import wallets per chain. Private keys are encrypted with AES-256-GCM (HKDF-derived from `WALLET_ENCRYPTION_KEY`).
- `/trade/[scanId]` — buy/sell from active wallets. Server signs with viem (EVM) or @solana/web3.js (SVM) and submits via Chainworks.
- `/history` — paginated transaction log with explorer deep-links.
- `/settings` — per-chain defaults for slippage, gas tiers, and buy presets.

## Layout

```
src/
├── auth.ts                      NextAuth v5 config
├── middleware.ts                Route protection
├── instrumentation.ts           Boot Chainworks + signals monitor at server start
├── app/
│   ├── (auth)/                  /login, /signup
│   ├── (app)/                   protected pages
│   └── api/                     REST + SSE
├── lib/
│   ├── config.ts                Ported from config.py (fee recipients, chain settings, signals)
│   ├── crypto.ts                AES-256-GCM private-key encryption
│   ├── chainworks/              Socket.IO client + EVM/SVM signing
│   ├── dexscreener/             REST client with 2s cache
│   ├── signals/                 Fetchers, monitor, SSE dispatcher
│   ├── scanning/                Address detection + scan dispatch
│   ├── trading/                 EVM/SVM buy/sell execution
│   └── wallets/                 Wallet generation/import
├── components/                  React components
└── hooks/                       useSignalFeed (SSE consumer)
```

## Security notes

- Private keys never leave the server. They're decrypted on demand inside trade flows, used to sign, and discarded.
- `WALLET_ENCRYPTION_KEY` is the master key — losing it means losing access to all stored wallets. Back it up.
- Sessions are JWTs in HTTP-only cookies (NextAuth default).
- Don't expose this app on the public internet without TLS and a hardened reverse proxy.

## Scripts

- `npm run dev` — dev server
- `npm run build` — production build
- `npm run typecheck` — TypeScript check
- `npm run db:migrate` — apply migrations
- `npm run db:seed` — seed AlertType rows
- `npm run db:reset` — wipe and re-apply (destructive)

## Operational tips

- The signals monitor pauses automatically when the database is unreachable; it resumes when the DB comes back.
- Chainworks connects lazily — the scanner/trading endpoints will return a helpful error if `CHAINWORKS_API_URL`/`CHAINWORKS_API_AUTH_TOKEN` are not set.
