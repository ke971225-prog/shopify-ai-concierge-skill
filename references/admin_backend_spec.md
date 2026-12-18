# Lightweight `2C2G` Backend & `/admin` Web Dashboard Spec

> Designed for a single `2 vCPU / 2 GB RAM` Ubuntu 22.04 VPS. Total memory footprint: ~120–220 MB. Zero Docker/Redis/Postgres overhead.

---

## 1. Directory Layout on VPS (`/opt/ai-concierge`)

```text
/opt/ai-concierge/
├── .env                  # Secrets (chmod 600, NEVER commit to Git)
├── app.py                # FastAPI server (storefront API + /admin web UI)
├── db.py                 # SQLite WAL helpers
├── router.py             # Dual-model intent router + reply generator
├── shopify_client.py     # Read-only Shopify Admin API order lookup
├── kb_snapshot.json      # Private 3-in-1 Knowledge Base (Single Source of Truth)
├── data/
│   └── concierge.db      # SQLite database (auto-created on boot)
└── templates/
    └── admin.html        # Single-page /admin dashboard (Inbox + KB CRUD + Health)
```

---

## 2. Environment Variables (`.env`)

```dotenv
# Public storefront origin(s), comma-separated (NEVER use *)
ALLOWED_ORIGINS=https://yourstore.com,https://www.yourstore.com

# Dual-Model LLM (OpenAI-compatible endpoint)
LLM_BASE_URL=https://api.openai.com/v1
LLM_API_KEY=sk-REPLACE_ME
ROUTER_MODEL=gpt-4o-mini
REPLY_MODEL=gpt-4o

# Shopify Read-Only Custom App (read_orders, read_products, read_customers ONLY)
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_ADMIN_TOKEN=shpat_REPLACE_ME
SHOPIFY_API_VERSION=2025-01

# Built-in /admin Web Dashboard Login
ADMIN_PASSWORD=CHANGE_TO_A_STRONG_PASSWORD
SESSION_SECRET=CHANGE_TO_32_CHAR_RANDOM_HEX

# Optional Email Alert when a ticket needs human help
ALERT_WEBHOOK_OR_SMTP_URL=
```

---

## 3. SQLite Schema (`data/concierge.db`, WAL Mode)

```sql
PRAGMA journal_mode=WAL;

CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY,
  visitor_email TEXT DEFAULT '',
  status TEXT DEFAULT 'ai_active',      -- 'ai_active' | 'needs_human' | 'human_active' | 'resolved'
  escalation_reason TEXT DEFAULT '',
  last_message_preview TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  sender TEXT NOT NULL,                 -- 'customer' | 'ai' | 'human'
  content TEXT NOT NULL,
  intent TEXT DEFAULT '',
  confidence REAL DEFAULT 1.0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES sessions(session_id)
);

CREATE TABLE IF NOT EXISTS router_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  user_message TEXT NOT NULL,
  intent TEXT NOT NULL,
  confidence REAL NOT NULL,
  needs_human INTEGER DEFAULT 0,
  latency_ms INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 4. API Endpoints

### Storefront Endpoints (CORS-restricted to `ALLOWED_ORIGINS`)
- `POST /api/chat`
  - Input: `{ session_id, message, page_url, visitor_email? }`
  - Logic:
    1. If `sessions.status == 'human_active'`, store customer message and return `{ mode: 'human_active', reply: null }` so AI never interrupts an active human conversation.
    2. Run **Router Model** -> `{ intent: 'faq'|'order_lookup'|'needs_human', confidence, order_number, email, needs_human, reason }`.
    3. If `intent == 'order_lookup'`: verify BOTH `order_number` AND `email` via Shopify Admin API (`GET /admin/api/{ver}/orders.json?name={order_number}&status=any`). Return ONLY safe fields (`order_status`, `fulfillment_status`, `tracking_company`, `tracking_url`, `line_item_titles`).
    4. If `needs_human == true` or `confidence < 0.72`: set `sessions.status = 'needs_human'`, save `escalation_reason`, return warm handoff reply.
    5. Otherwise run **Reply Model** grounded in `kb_snapshot.json`, run `never_mention` redline check, store reply, and return `{ reply, stage_label, cards?, status }`.
- `GET /api/chat/poll?session_id=<id>&after_id=<last_msg_id>`
  - Lightweight 4-second poll while the drawer is open so human replies from `/admin` appear live in the customer's chat drawer.

### Admin Web Dashboard Endpoints (Session Cookie Auth Required)
- `GET /admin` — Renders `templates/admin.html` (Login screen if unauthenticated; 3-tab dashboard once logged in).
- `POST /api/admin/login` / `POST /api/admin/logout` — Cookie auth (`HttpOnly`, `SameSite=Lax`, `Secure`).
- `GET /api/admin/sessions?status=all|needs_human|ai_active|resolved` — Lists conversations sorted by `needs_human` first, then `updated_at DESC`.
- `GET /api/admin/sessions/{session_id}` — Returns full message history + escalation reason.
- `POST /api/admin/reply` — Input: `{ session_id, content, resolve_after? }`. Saves `sender='human'`, sets `status='human_active'` (or `'resolved'`), and triggers live delivery via `/api/chat/poll`.
- `GET /api/admin/kb` / `POST /api/admin/kb` / `DELETE /api/admin/kb/{card_id}` — Visual CRUD for `kb_snapshot.json` Fact Cards (recomputes `sha256` & reloads in memory).
- `POST /api/admin/kb/promote` — **1-Click Closed Loop**: Takes a customer question + store owner's human reply from any ticket, creates a new Fact Card in `kb_snapshot.json`, and makes AI know the answer permanently.
- `GET /api/admin/health` — Returns Shopify Read-Only API check, KB card count + `sha256`, and last 50 `router_logs`.

---

## 5. Production `systemd` & Caddy HTTPS Setup

### `/etc/systemd/system/ai-concierge.service`
```ini
[Unit]
Description=Shopify AI Concierge Backend
After=network.target

[Service]
Type=simple
WorkingDirectory=/opt/ai-concierge
EnvironmentFile=/opt/ai-concierge/.env
ExecStart=/opt/ai-concierge/.venv/bin/uvicorn app:app --host 127.0.0.1 --port 8000 --workers 1
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

### `/etc/caddy/Caddyfile`
```caddyfile
chat.yourstore.com {
    reverse_proxy 127.0.0.1:8000
}
```

Enable and verify:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now ai-concierge
sudo systemctl reload caddy
curl -s https://chat.yourstore.com/api/admin/health
```
