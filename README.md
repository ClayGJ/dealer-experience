# Kia Dealer Experience

Next.js AI **Dealer Assistant** for Kia retailers. Helps advisors engage customers and convert — on a **CDP / DMS / CRM** backbone — with **teaching tools** and **vehicle information tools**. Conversation signals are modeled after the Kia Easy Drive test-drive assistant (`kia-test-drive/apps/web`).

## What's included

| Layer | Role |
|--------|------|
| **CDP** | Identity, channels, engagement score, propensity |
| **DMS** | Inventory search, deals, appointments |
| **CRM** | Timeline, notes, outreach drafts |
| **Vehicle tools** | Approved product facts & talking points (EV6, Telluride, Sportage) |
| **Teaching tools** | Moment-based coach scripts (highway ADAS, regen, charging, ownership) |

## Quick start

```bash
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) → **Launch dealer assistant**.

Without `OPENAI_API_KEY`, the chat API runs a **demo tool path** so the UI stays usable. With a key, the assistant uses OpenAI function calling against the full tool set.

```bash
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini   # optional
```

## App routes

- `/` — brand landing
- `/assistant` — dealer assistant workspace (customer context + chat + CRM timeline)
- `POST /api/chat` — assistant + tools
- `GET /api/context` — CDP/DMS/CRM snapshot for the selected customer

## Try asking

- “Build a conversion plan for this customer after Easy Drive.”
- “Teach me the highway ADAS moment for EV6.”
- “What EV6 inventory should I put them in?”
- “Draft an SMS to re-engage on lease options.”

## Architecture

```
src/
  app/                 # Next.js App Router (landing, assistant, APIs)
  lib/
    backbone/          # Mock CDP · DMS · CRM store (swap for real integrations)
    knowledge/         # Vehicle facts + teaching lessons
    tools/             # OpenAI tool definitions + executors
    agent/             # System prompt for the dealer assistant
```

Mock data includes **Maya Chen** (post–Easy Drive EV6 / lease / Model Y signals) so advisors can rehearse conversion plays immediately.

## Easy Drive lineage

Vehicle knowledge and dealer-journey ideas reuse patterns from `kia-test-drive/apps/web` (scripted teaching moments, discovery signals, EV6 knowledge). This app turns those into **advisor-facing tools** on top of CDP/DMS/CRM instead of a customer voice experience.
