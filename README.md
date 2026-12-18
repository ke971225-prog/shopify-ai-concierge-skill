# Shopify AI 拟人客服 + 闭源知识库 + 网页人工后台（零基础 Codex Skill）

> **给完全零基础的 Shopify 独立站卖家**：不需要懂服务器命令、不需要懂复杂的第三方 Agent 中间件、不需要买昂贵的第三方 SaaS。把这份 Skill 交给你的 **Codex（或其他编程 Agent）**，它会一步步带你：
> 1. **先画图确认界面**（前台客服气泡/抽屉 + 后台网页工作台），看图定好按钮和功能再写代码；
> 2. **自动采集 3 合 1 闭源知识库**（你自己的店铺 FAQ + 3–5 家竞品 FAQ + 亚马逊同类差评/QA），全部存在你自己的服务器里，不公开、不外泄；
> 3. **部署双模型 AI 客服 + 网页版 `/admin` 人工接管后台** 到一台便宜的 `2核2G` 云服务器（约 $4–$6/月），AI 答不上来时自动标红，你打开浏览器就能直接回复客户，并**一键把新问答沉淀回知识库**。

---

## 整体架构一览

```text
[Shopify 独立站访客]
        │  (<1.5KB 懒加载入口，不影响手机加载速度)
        ▼
[拟人客服气泡 & 侧滑抽屉] ──(HTTPS)──▶ [你的 2核2G VPS: FastAPI + SQLite + Caddy]
                                              │
                     ┌────────────────────────┼────────────────────────┐
                     ▼                        ▼                        ▼
           [1. 快速判断模型 Router]   [2. 闭源私域知识库]      [3. Shopify 只读查单]
           (判断: 问答 / 查单 / 转人工) (自家+竞品+亚马逊差评)    (订单号+邮箱双重核验)
                     │
                     ▼ (AI 答不上来 / 客户要找真人)
         [内置网页后台 https://chat.你的域名/admin]
         ├── 💬 对话收件箱（筛选「🔴 待人工处理」，直接回复客户）
         ├── 📚 知识库管理（可视增删改 + 一键把人工回复沉淀为 FAQ）
         └── ⚙️ 店铺状态与路由日志
```

---

## 小白 3 步快速开始

### 第一步：把 Skill 放到你的 Codex 目录

在终端（PowerShell / Terminal）运行下面命令，或者直接把本仓库下载解压到 `~/.codex/skills/shopify-ai-concierge/`：

```bash
git clone https://github.com/ke971225-prog/shopify-ai-concierge-skill.git ~/.codex/skills/shopify-ai-concierge
```

> **Windows 用户路径**：`C:\Users\你的用户名\.codex\skills\shopify-ai-concierge\`
> **Mac / Linux 用户路径**：`~/.codex/skills/shopify-ai-concierge/`

### 第二步：准备 4 样基础材料（不会的话让 Codex 一步步教你）

1. **一台 2核2G 的 Linux 云服务器（VPS）**：Ubuntu 22.04，40GB 硬盘即可（月费约 $4–$6），拿到公网 IP 和 root 登录方式。
2. **一个二级域名**：比如 `chat.yourstore.com`，在域名后台把 A 记录指向你的 VPS IP。
3. **大模型 API Key**：支持 OpenAI 兼容格式（建议配一大一小两个模型：小模型做快速意图分类，大模型写有温度的回复）。
4. **Shopify 只读查单凭证（Custom App）**：只需要 3 个**只读**权限（`read_orders`、`read_products`、`read_customers`）。**注意：绝对不需要碰 Shopify Payments，也不需要任何收款/写订单权限！**（详细点哪几个按钮见 `SKILL.md` 的 Phase 0）。

### 第三步：把下面这段话直接复制发给你的 Codex

```text
请先完整阅读我的 ~/.codex/skills/shopify-ai-concierge/SKILL.md 以及 references/ 目录下的所有文件。
我是完全零基础的新手，请你严格按照 SKILL.md 的 Phase 0 到 Phase 6 一步步带我做：
1. 先带我核对 Phase 0 清单（哪里不懂就一步步截图级指导我点哪里）；
2. 在写任何一行代码之前，必须先进入 Phase 1：帮我生成「前台客服（电脑端+手机端）」和「/admin 网页人工后台」的界面效果图，让我看图确认需要哪些功能、按钮和文案风格；
3. 我点头确认效果图后，再帮我抓取整理 3 合 1 闭源知识库，并开发部署整套系统到我的 2核2G VPS 和 Shopify 主题。
现在请从 Phase 0 开始问我第一个问题。
```

---

## 仓库文件说明

| 文件 | 作用 |
| :--- | :--- |
| `SKILL.md` | Codex 的完整 6 阶段执行手册（零基础防踩坑全流程） |
| `references/concierge-ui-starter.css` | 经过真实转化验证的前台拟人客服 UI 样式与呼吸动效 |
| `references/concierge-lazy-loader-starter.js` | `<1.5KB` 零阻塞懒加载启动脚本（保护手机首屏速度） |
| `references/kb_snapshot_template.json` | 3 合 1 闭源知识库（事实卡 + 商业红线 + 竞品/亚马逊避坑）标准模板 |
| `references/admin_backend_spec.md` | `2C2G` 轻量后端（FastAPI + SQLite + `/admin` 网页工作台 + Caddy HTTPS）完整接口与表结构规范 |

---

## English Quick Overview

A turnkey, beginner-proof **Codex Skill** to build a **human-like Shopify AI Customer Concierge** with a **private 3-in-1 Knowledge Base** and a **built-in `/admin` Web Human-Handoff Inbox** on a cheap `2C2G` VPS—no third-party SaaS lock-in, no complex external orchestrators.

1. Clone this repo into `~/.codex/skills/shopify-ai-concierge/`.
2. Ask Codex to follow `SKILL.md` from **Phase 0 to Phase 6** (Visual-First mockups before coding -> 3-in-1 private KB scraping -> Dual-Model FastAPI + SQLite `/admin` backend -> Zero-blocking Shopify storefront widget).
