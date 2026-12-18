---
name: shopify-ai-concierge
description: Turnkey beginner-friendly playbook for Codex/Agents to build a human-like Shopify AI Customer Concierge, a private 3-in-1 Knowledge Base (own store + competitors + Amazon reviews), a Dual-Model Router backend, and a built-in /admin Web Human-Handoff Dashboard on a 2C2G VPS. Enforces Visual-First UI mockup confirmation before writing any code.
---

# Shopify AI Human-Like Concierge & Private `/admin` Inbox Playbook

> **Audience**: This skill is designed for a **total beginner store owner** whose Codex/Agent has **zero prior memory**.
> **Core Rule**: Never jump straight into coding. Never assume the user knows server jargon, Shopify API screens, or how to design a UI. Walk them step by step from **Phase 0 -> Phase 6**, explaining every step in plain language, and **always generate visual UI mockups for approval BEFORE writing code**.

---

## Architecture at a Glance (Keep It Lean & Self-Contained)

- **No heavy SaaS / No external agent middleware** (do NOT introduce Chatwoot, Dify, Docker Swarm, Kubernetes, or external chat bots).
- **Single cheap VPS (`2 vCPU / 2 GB RAM / 40 GB SSD`, Ubuntu 22.04)**: Runs **1 Python FastAPI app + 1 SQLite database + Caddy (auto HTTPS)**. Uses `< 250 MB RAM`.
- **Two UIs you build for the user**:
  1. **Storefront Widget**: Human-like floating avatar FAB + slide-over drawer embedded in Shopify (`< 1.5 KB` lazy-loaded stub so mobile PageSpeed is untouched).
  2. **Built-in `/admin` Web Dashboard**: Password-protected browser console at `https://chat.<domain>/admin` with 3 tabs:
     - **Inbox (`💬`)**: All customer conversations, `🔴 Needs Human` filter, direct human reply (live push if customer is online, email fallback if offline).
     - **Private Knowledge Base (`📚`)**: Visual FAQ & policy editor + **1-click "Save Q&A to KB"** closed loop.
     - **Store & Health (`⚙️`)**: Shopify read-only order lookup health check + Dual-Model router logs.

---

## Phase 0: Beginner Prerequisites & Guided Setup (Walk Through 1-by-1)

Ask the user which of the following 5 items they already have, and guide them click-by-click for anything missing:

### 0.1 Server (VPS)
- **Recommended spec**: `2 vCPU, 2 GB RAM, 40 GB SSD`, **Ubuntu 22.04 LTS** (~$4–$6/month, e.g. Hetzner, Vultr, DigitalOcean, RackNerd, LightNode).
- **What you need**: Server IPv4 address + SSH login (`root` + password or SSH key).

### 0.2 Subdomain (for HTTPS)
- Pick a clean subdomain such as `chat.yourstore.com` or `support.yourstore.com`.
- In the domain DNS panel (Cloudflare / Namecheap / GoDaddy), add an **A Record**:
  - Name: `chat`
  - Value: `<VPS_IP>`
  - Proxy status: **DNS Only** (gray cloud) during initial Caddy SSL issuance.

### 0.3 Dual-Model LLM API Keys (OpenAI-Compatible)
- **Router / Classifier Model** (fast, cheap, JSON output): e.g. `gpt-4o-mini` / `gemini-2.5-flash` / `deepseek-chat`.
- **Primary Reply Model** (warm, human-like tone): e.g. `gpt-4o` / `claude-sonnet` / `gemini-2.5-pro` (or same model with tighter system prompt if budget is small).
- Ask the user for `LLM_BASE_URL`, `LLM_API_KEY`, `ROUTER_MODEL`, and `REPLY_MODEL`.

### 0.4 Shopify Read-Only Order Lookup Token (CRITICAL: NOT Shopify Payments!)
Many beginners confuse **Shopify Payments** (money/payouts) with **Shopify Admin API** (reading order status). Explain this clearly:
> **You do NOT touch Shopify Payments, and this token CANNOT refund, edit orders, or touch money.**

Guide the user step by step in Shopify Admin:
1. Open Shopify Admin -> bottom-left **Settings** -> **Apps and sales channels**.
2. Click **Develop apps** -> (if first time, click **Allow custom app development**).
3. Click **Create an app** -> Name it `AI Concierge Read-Only`.
4. Open **Configuration** -> **Admin API integration** -> click **Configure**.
5. Check **ONLY these 3 read-only scopes**:
   - `read_orders` (to check shipping status & tracking link)
   - `read_products` (to recommend exact products & prices)
   - `read_customers` (to verify email matches the order number)
6. Click **Save** -> switch to **API credentials** tab -> click **Install app**.
7. Reveal and copy the **Admin API access token** (`shpat_...`) **once** and store it ONLY in the VPS `.env` file (never commit to Git, never put in frontend JS!).

### 0.5 Brand Persona & Human Avatar
- Ask for: Store URL, Brand Name, Support Email, Persona Name (e.g., `Hannah`, `Claire`, `Maya`), and a warm, natural smiling human portrait photo (cropped to `200×200` WebP, `< 15 KB`).

---

## Phase 1: Visual-First Gate (MANDATORY — Generate UI Mockups BEFORE Coding!)

**HARD RULE**: Do NOT write HTML/CSS/Python code until the user has **seen generated visual mockups** and confirmed the exact layout, buttons, and features.

1. **Generate 3 UI Mockup Images** (using your image generation tool, or if unavailable in the environment, render a clean static HTML visual preview and take screenshots to show the user):
   - **Mockup A — Desktop Storefront Widget**: Show the store's brand colors, bottom-right breathing human avatar pill (`[Smiling Portrait + Green Dot] Chat with <Name> / Usually replies in seconds`), subtle greeting bubble, and the `480px` slide-over drawer with 2-column boutique product cards + quick-reply chips + truthful status line (`Checking order #...`).
   - **Mockup B — Mobile Storefront Widget (`390×844`)**: Show the `50px` circular avatar bubble on the bottom-right (no text pill, no greeting bubble on mobile), lifted cleanly above any sticky "Add to Cart" bar, opening into a `100dvh` full-screen chat drawer.
   - **Mockup C — Built-in `/admin` Web Dashboard**: Show a clean 2-pane web workspace:
     - Left sidebar: Conversation list with status badges (`🔴 Needs Human`, `🟢 AI Handled`, `✅ Resolved`) + filter tabs.
     - Right main panel: Chat transcript, customer order card (if verified), human reply box, and a prominent **"✨ Save Q&A to Knowledge Base"** button + top tab switcher (`💬 Inbox` | `📚 Knowledge Base` | `⚙️ Settings`).
2. **Feature & Button Confirmation Checklist**: Present the mockups to the user and ask them to confirm:
   - Do you like the colors, avatar style, and button wording?
   - Which quick-reply chips should appear first (e.g. `Track my order`, `Shipping times`, `Size / Product help`, `Talk to a human`)?
   - In `/admin`, do you want email notifications when a `🔴 Needs Human` ticket arrives?
3. **Only proceed to Phase 2 after the user approves the mockups.**

---

## Phase 2: Human-Like Concierge Design & Anti-AI-Leak Rules

Make the storefront concierge feel like a warm, attentive boutique specialist—**never** like a robotic LLM:

1. **Visual Humanity**:
   - Real smiling portrait avatar + gentle breathing halo + green online dot (`references/concierge-ui-starter.css`).
   - Warm brand palette (never default cold `#007bff` blue or generic robot icons).
2. **Conversational Humanity**:
   - **Short, natural paragraphs** (2–4 sentences max per bubble; never output walls of bullet-point markdown essays).
   - **Truthful stage indicator**: Show a calm single-line status while processing (`Looking up your order...`, `Checking shipping policy...`) instead of fake typing loops.
   - **Natural escalation**: When escalating to a human, say: *"Let me double-check this with our team for you—I've flagged your message for our specialist. Drop your email if you'd like us to follow up there too!"* (Never say *"As an AI language model, I cannot..."*).
3. **Strict Anti-Leak Redlines (`neverMention`)**:
   - Hard-ban internal words in the system prompt and output filter: `AI`, `LLM`, `ChatGPT`, `GPT`, `bot`, `prompt`, `system instruction`, `knowledge base`, `database`, `JSON`, `API`, `VPS`, `Shopify Admin`.
   - Never hallucinate discount codes, refund approvals, or custom policy exceptions not present in `kb_snapshot.json`.

---

## Phase 3: 3-in-1 Private Knowledge Base Pipeline (Closed-Source on User's VPS)

Guide Codex to build a **Single Source of Truth** (`kb_snapshot.json`, modeled after Fact Cards) from 3 sources, stored **privately** on the user's VPS (never exposed publicly):

1. **Source 1 — User's Own Shopify Store**:
   - Fetch the store's Shipping Policy, Refund/Return Policy, FAQ page, Contact page, and top-selling product descriptions/variants.
2. **Source 2 — 3 to 5 Competitor Stores**:
   - Ask the user for 3–5 competitor URLs (or search top niche competitors).
   - Extract their public FAQ questions, warranty terms, shipping promises, and sizing/usage guidance to spot questions customers frequently ask that the user's own store hasn't answered yet.
3. **Source 3 — Amazon Top-Seller 1–3 Star Reviews & Q&A**:
   - Search top Amazon listings in the same product category for **1–3 star complaints** and **Customer Q&A** (e.g., sizing confusion, battery/material misconceptions, gift packaging, delivery expectations).
   - Turn each recurring pain point into a **proactive, honest FAQ card** tailored to the user's actual product specs.
4. **Synthesize & Verify (`references/kb_snapshot_template.json`)**:
   - Compile all facts into structured Fact Cards (`id`, `category`, `question_patterns`, `verified_answer`, `source_tag`, `commercial_redlines`).
   - Show the user a plain-language summary of all draft FAQ cards so they can correct any numbers (shipping days, return window, warranty) before saving to `kb_snapshot.json` with a `version` and `sha256` hash.

---

## Phase 4: Dual-Model Backend + Built-in `/admin` Web Dashboard

Implement the exact lightweight backend defined in `references/admin_backend_spec.md` using **Python 3.11 + FastAPI + SQLite (WAL mode)**:

1. **Dual-Model Routing Flow (`/api/chat`)**:
   - **Step A — Fast Router Model** (returns strict JSON `{intent, confidence, order_number, email, needs_human, reason}`):
     - `faq`: Standard pre-sale / policy / product question -> answered from `kb_snapshot.json` Fact Cards.
     - `order_lookup`: Customer asks about an order -> **MUST require BOTH Order # AND Email** to match Shopify Admin API (`read_orders`) before returning ONLY safe fields (`order_status`, `fulfillment_status`, `tracking_company`, `tracking_url`, `line_item_titles`). Never expose full street address, phone, or billing data!
     - `needs_human`: Triggered if `confidence < 0.72`, customer explicitly asks for a human/agent, or topic hits a commercial redline (refund dispute, damaged item claim, wholesale/custom quote, angry sentiment).
   - **Step B — Primary Reply Model**:
     - Generates a warm, concise reply strictly grounded in the matched Fact Cards or verified safe order summary.
   - **Step C — Human Handoff State**:
     - When `needs_human = 1`, mark the SQLite session `status = 'needs_human'`, optionally send an email alert via SMTP/Resend, and pause auto-AI replies on that session once a human agent replies (so AI never talks over the store owner!).
2. **Built-in `/admin` Web Dashboard**:
   - Protected by HTTP session cookie + strong password from `.env` (`ADMIN_PASSWORD_HASH`).
   - **Tab 1 (`💬 Inbox`)**: Filter (`All` / `🔴 Needs Human` / `🟢 AI` / `✅ Resolved`), view full chat history, reply directly (storefront polls `/api/chat/poll` every 4s while open, so human replies appear live; if customer left and provided email, send email reply).
   - **Tab 2 (`📚 Knowledge Base`)**: Add/Edit/Delete Fact Cards visually + **"✨ Save Q&A to KB"** button on any resolved conversation to turn a human answer into a reusable FAQ card immediately (auto-reloads `kb_snapshot.json`).
   - **Tab 3 (`⚙️ Settings & Health`)**: Live status badge for Shopify Read-Only API, LLM Router latency, and last 50 routing decisions.

---

## Phase 5: Zero-Blocking Shopify Storefront Integration (8 Production Guardrails)

Embed the concierge into the user's **duplicate/draft Shopify theme first** (never edit live theme without testing!):

1. **Use the Starter Files**:
   - Copy `references/concierge-ui-starter.css` -> `assets/concierge.css` (customize `:root` / `.c-concierge` brand tokens).
   - Copy `references/concierge-lazy-loader-starter.js` -> inline `<1.5 KB` stub in `snippets/ai-concierge.liquid` (rendered once at the bottom of `layout/theme.liquid`).
2. **Enforce All 8 Production Guardrails**:
   - **Zero-blocking boot**: Never load the full chat JS/CSS in `<head>`. Boot only on user intent (`pointerenter`/`touchstart`/`click`) or `load + 2.5s + requestIdleCallback`.
   - **Mobile `100dvh`**: Use `height: 100dvh; max-height: 100dvh;` on `.c-drawer` so iOS Safari keyboard & address bar never clip the input box.
   - **Body-class mobile sticky-bar yield** (critical race-condition fix!): When a product page has a bottom sticky "Add to Cart" bar, toggle `document.body.classList.add('c-hide-fab')` (or `.c-fab--lifted`) on `<body>` rather than only on `#conciergeFab`, so even if the widget mounts lazily *after* page load, it immediately yields and never covers the Add to Cart button.
   - **Desktop-only greeting bubble**: Hide `.c-bubble` on `<= 640px` viewports.
   - **Lazy product card images**: Every `<img>` inside chat product cards must have `loading="lazy" decoding="async"`.
   - **Safe area insets**: Respect `env(safe-area-inset-bottom)` on iPhone home bar.
   - **CORS strict allowlist**: Backend `ALLOWED_ORIGINS` must list ONLY the user's exact storefront domain(s) (never `*`).
   - **No secrets in Liquid**: Storefront JS talks ONLY to `https://chat.<domain>/api/chat` — zero API keys or Shopify tokens in browser code.

---

## Phase 6: `2C2G` VPS Deployment (`systemd` + Caddy) & Pre-Launch QA

1. **Deploy on Ubuntu 22.04 VPS**:
   - Install Python 3.11 venv, `fastapi`, `uvicorn`, `httpx`, `aiosqlite`, `jinja2`, `python-dotenv`.
   - Create `systemd` service `/etc/systemd/system/ai-concierge.service` bound to `127.0.0.1:8000` with `Restart=always`.
   - Install **Caddy** and configure `/etc/caddy/Caddyfile` to reverse-proxy `chat.<domain>` -> `127.0.0.1:8000` (automatic free Let's Encrypt HTTPS!).
2. **Mandatory 5-Point Pre-Launch QA Checklist** (test on Shopify Draft Theme + real mobile viewport):
   - [ ] **Speed check**: Storefront initial load does NOT fetch `concierge-core.js` until hover/tap or idle.
   - [ ] **Human FAQ test**: Ask 3 store policy questions -> replies are short, warm, accurate, and contain zero banned AI words.
   - [ ] **Order lookup security test**: Ask for an order with wrong email -> rejected politely; ask with matching Order # + Email -> returns status & tracking link only.
   - [ ] **Human handoff closed loop**: Say *"I want to talk to a real person about a damaged item"* -> session turns `🔴 Needs Human` in `/admin` -> reply from `/admin` appears in storefront chat -> click **"Save Q&A to KB"** and verify it persists.
   - [ ] **Mobile overlap test (`390×844`)**: Avatar does not block mobile sticky Add to Cart bar; drawer opens cleanly at `100dvh` and scrolls smoothly.
