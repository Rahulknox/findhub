# FindHub — Autonomous Multi-Agent AI Lost & Found Platform

**Live Demo:** `https://findhub.rahulknox.in` (Vercel)  
**Repository:** `https://github.com/Rahulknox/findhub`

---

## 1. Chosen Vertical & Problem Statement
- **Vertical:** **Campus Life | Automation | Image Intelligence | Multi-Agent Collaboration**
- **Problem Statement:** Develop an AI-powered Lost & Found platform that intelligently matches lost and found items using images, descriptions, timestamps, and locations. The system must autonomously identify potential matches, verify ownership through relevant questions, notify users, and facilitate item recovery through an agentic workflow.

---

## 2. Approach and Logic

Traditional Lost & Found portals rely on manual browsing and brittle keyword search. **FindHub** replaces manual triage with a **5-Agent Collaborative Mesh** (`backend/src/services/agentOrchestrator.ts`) paired with **pixel-level image intelligence** (`backend/src/services/visionService.ts`).

```mermaid
flowchart LR
    U[Item Report + Photo] --> V[VisionAgent]
    V -->|Dominant Colors + 64-bit dHash + 48-bin RGB Histogram| M[MatcherAgent]
    M -->|4-Signal Fusion >= 60%| R1[RecoveryAgent: Match Notification]
    C[Claimant Challenge] --> VER[VerifierAgent]
    VER -->|Trait & Context Score| FG[FraudGuardAgent]
    FG -->|Risk LOW / MEDIUM / HIGH| R2[RecoveryAgent: Handover Pass + QR + PDF]
```

### Multi-Agent Responsibilities
1. **`VisionAgent` (`backend/src/services/visionService.ts`)**:
   - Decodes uploaded PNG/JPEG/SVG images using `jimp` (no external vision API dependency required).
   - Extracts **Top 4 Dominant Colors** (quantized RGB buckets mapped to human color names + hex + coverage %), a **64-bit Perceptual Difference Hash (`dHash`)**, a **48-bin normalized RGB color histogram**, **edge/surface complexity**, **lighting classification** (`dark` / `balanced` / `bright`), and **aspect ratio**.
2. **`MatcherAgent` (`backend/src/services/agentOrchestrator.ts`)**:
   - Autonomously scans opposite-type reports (`lost` ↔ `found`) and computes a weighted 4-signal score:
     $$\text{Score} = 0.35 \cdot S_{\text{visual}} + 0.35 \cdot S_{\text{text}} + 0.15 \cdot S_{\text{location}} + 0.15 \cdot S_{\text{time}}$$
   - **Visual ($S_{\text{visual}}$)**: `0.40 * Hamming(dHash) + 0.45 * Cosine(RGB_Histogram) + 0.15 * Structural`.
   - **Semantic Text ($S_{\text{text}}$)**: Stop-word-filtered Jaccard overlap across category, color, material, and description + category/color alignment boosts.
   - **Spatial ($S_{\text{location}}$)**: Exact campus zone match (`1.0`) or Haversine decay (`exp(-distKm / 0.8)`).
   - **Temporal ($S_{\text{time}}$)**: Exponential decay over 72h with a causality boost when `foundAt >= lostAt`.
3. **`VerifierAgent`**:
   - Dynamically generates **3 item-specific ownership challenge questions** (tailored to category, visual attributes, and campus zone/time) without exposing ground-truth answers.
   - Evaluates claimant responses and proof text against ground-truth attributes, zone name, and extracted visual colors to compute a `0–100%` verification score and confidence tier (`full` / `partial` / `low`).
4. **`FraudGuardAgent`**:
   - Checks for duplicate active claims from the same user, competing claims on the item, low-specificity answers, and weak trait correlation, assigning `LOW`, `MEDIUM`, or `HIGH` risk.
5. **`RecoveryAgent`**:
   - Automatically issues a **6-character Handover Pass** (`FH-XXXXXX`) + deterministic QR matrix for cleared claims (`score >= 70%` and `LOW` risk), dispatches in-app notifications (`NotificationModel`) to both claimant and finder, and generates downloadable **PDF Handover Certificates** via `PDFKit` (`letterService.ts`).

---

## 3. How the Solution Works (End-to-End Flow)

1. **Sign In (`/login`)**: Users sign in with institutional credentials or use **1-Click Instant Demo Access** (`Student`, `Finder`, `Admin`).
2. **Report Item (`/report`)**: Uploading a photo triggers `VisionAgent` live in the UI, displaying dominant color swatches and `dHash`. Submitting runs `MatcherAgent` automatically and links any high-confidence counterparts.
3. **Inspect & Scan (`/inventory`, `/item/:id`)**: Users filter campus items by type/category/keyword and view 4-signal match breakdowns (`Visual`, `Semantic`, `Zone`, `Time`) with an on-demand **Run Multi-Agent Match Scan** trigger.
4. **Verify Ownership & Recover (`/claim/:itemId`, `/my-claims`)**: Claimants answer `VerifierAgent`'s 3 tailored questions. Verified claims receive an instant **Handover Pass** (`FH-XXXXXX`), QR code, and downloadable **PDF Handover Certificate**.
5. **Agent Command Center (`/agent-hub`)**: Live observability view showing all 5 online agents, an interactive **VisionAgent Pixel & dHash Lab**, and step-by-step **Multi-Agent Collaboration Traces** with per-agent latency and handoff targets.

---

## 4. Assumptions Made
- **Campus Geo-Fencing**: Campus locations are represented as GeoJSON Polygons (`CampusZoneModel`) with a `2dsphere` index; items without explicit GPS coordinates use their selected zone's anchor coordinates.
- **Zero-Config Local vs. Serverless Persistence**: Locally, if `MONGODB_URI` is unreachable, `database.ts` falls back to `mongodb-memory-server` and `autoSeed.ts` seeds 3 demo users, 5 campus zones, and 6 items. On Vercel Serverless (`VERCEL=1`), `MONGODB_URI` (e.g., MongoDB Atlas) provides persistence, and image uploads fall back to stateless base64 data URIs if Cloudinary credentials are omitted.
- **Causal Recovery Window**: Found items reported up to 48 hours after a lost timestamp receive a causality boost; items found more than 24 hours before the reported lost time are penalized.

---

## 5. Key API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service & database health check |
| `POST` | `/api/v1/auth/login` | Authenticate user & issue JWT |
| `POST` | `/api/v1/items` | Submit lost/found item & trigger `VisionAgent` + `MatcherAgent` |
| `POST` | `/api/v1/agents/analyze-image` | Run `VisionAgent` pixel & `dHash` analysis on an image |
| `POST` | `/api/v1/agents/match/:itemId` | Run 5-agent matching pipeline for an item |
| `GET` | `/api/v1/agents/verification-questions/:itemId` | Generate `VerifierAgent` ownership challenge questions |
| `POST` | `/api/v1/agents/verify-claim` | Orchestrate `VerifierAgent` + `FraudGuardAgent` + `RecoveryAgent` |
| `GET` | `/api/v1/agents/runs` | Fetch live multi-agent collaboration traces |
| `GET` | `/api/v1/claims/:id/handover-pdf` | Download official FindHub PDF Handover Certificate |

---

## 6. Repository Structure

```text
findhub/
├── api/[...slug].ts          # Vercel serverless catch-all Express entrypoint
├── vercel.json               # Unified frontend + serverless API routing
├── backend/
│   ├── src/
│   │   ├── config/           # Env, zero-config MongoDB, Redis/memory fallback
│   │   ├── models/           # Mongoose schemas (Items, Claims, Zones, AI, Users)
│   │   ├── routes/v1/        # REST endpoints (auth, items, agents, claims, uploads)
│   │   ├── services/         # visionService.ts, agentOrchestrator.ts, letterService.ts
│   │   └── scripts/          # autoSeed.ts (demo users, zones, items, initial runs)
│   └── tests/                # Vitest unit & integration suites
└── frontend/
    └── src/
        ├── components/       # Top navigation, Layout, LogoutConfirmModal, CampusMap
        └── pages/            # LandingPage, Login, Dashboard, ItemInventory, ItemDetails,
                              # AgentHub, ReportItem, SubmitClaim, MyClaims, Notifications, Profile
```

---

## 7. Quick Start & Verification

### Local Development
```bash
# Terminal 1 — Backend (http://localhost:3000)
cd backend
npm install
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm install
npm run dev
```

### Demo Accounts (1-Click on `/login`)
- **Student:** `student@findhub.edu` / `FindHub@123`
- **Finder:** `finder@findhub.edu` / `FindHub@123`
- **Admin:** `admin@findhub.edu` / `FindHub@123`

### Running Tests & Builds
```bash
# Backend unit tests & type-check
cd backend && npx vitest run tests/unit/visionService.test.ts tests/unit/config.test.ts && npx tsc --noEmit

# Frontend production build
cd frontend && npm run build
```

---

## 8. Security & Accessibility
- **Security**: Argon2id password hashing, JWT bearer auth, Zod request validation, CORS origin allowlisting, and no committed secrets in `.env.example`.
- **Accessibility**: Semantic `<label htmlFor>` associations, `id`/`name`/`autoComplete` attributes on form inputs, `role="search"`, and `aria-label` controls across interactive elements.
