# AI Powered Interactive Hardware Lab™ — Payment Gateway Integration Guide (India + Global)

This guide defines the production billing architecture, payment gateway selection, Indian regulatory compliance (RBI e-Mandate / UPI Autopay & 18% GST), global Merchant-of-Record (MoR) vs. Stripe trade-offs, Firestore data model, webhook signature verification, server-side quota enforcement across `backend/` and `hardware-compiler-service/`, and B2B School / Atal Tinkering Lab (ATL) procurement workflows.

> For infrastructure deployment, Cloud Run IAM isolation, and Secret Manager setup referenced throughout this guide, see [`GCP_Production_Deployment_Guide.md`](./GCP_Production_Deployment_Guide.md).

---

## Table of Contents

1. [Codebase Alignment & Current Monetization Gaps](#1-codebase-alignment--current-monetization-gaps)
2. [Gateway Selection & Merchant-of-Record (MoR) Trade-Off Analysis](#2-gateway-selection--merchant-of-record-mor-trade-off-analysis)
   - [2.1 India Domestic (INR): Razorpay, RBI e-Mandate & 18% GST](#21-india-domestic-inr-razorpay-rbi-e-mandate--18-gst)
   - [2.2 Global Markets (USD/EUR/GBP): Stripe vs. Merchant of Record](#22-global-markets-usdeurgbp-stripe-vs-merchant-of-record)
   - [2.3 Phase 1 vs. Phase 2 Recommendation](#23-phase-1-vs-phase-2-recommendation)
3. [Unified Billing Architecture & Geo-Routing](#3-unified-billing-architecture--geo-routing)
   - [3.1 Geo-Routing & Currency Selection](#31-geo-routing--currency-selection)
   - [3.2 Sequence Diagrams](#32-sequence-diagrams)
4. [Firestore Billing & Entitlement Schema](#4-firestore-billing--entitlement-schema)
   - [4.1 Collections Specification](#41-collections-specification)
   - [4.2 Firestore Security Rules & Composite Indexes](#42-firestore-security-rules--composite-indexes)
5. [Webhook & Entitlement Enforcement Implementation](#5-webhook--entitlement-enforcement-implementation)
   - [5.1 Required Dependencies (`backend/package.json` & `hardware-compiler-service/requirements.txt`)](#51-required-dependencies-backendpackagejson--hardware-compiler-servicerequirements-txt)
   - [5.2 Raw-Body HMAC Signature Verification in `backend/src/index.ts`](#52-raw-body-hmac-signature-verification-in-backendsrcindexts)
   - [5.3 Idempotent Webhook Processing Pattern](#53-idempotent-webhook-processing-pattern)
   - [5.4 Server-Side AI Quota Middleware (`backend/src/index.ts`)](#54-server-side-ai-quota-middleware-backendsrcindexts)
   - [5.5 Protecting `hardware-compiler-service` Against Direct Quota Bypass](#55-protecting-hardware-compiler-service-against-direct-quota-bypass)
6. [B2B School, College & ATL Lab Invoicing & Licensing](#6-b2b-school-college--atl-lab-invoicing--licensing)
   - [6.1 Seat-Based License Keys & Domain Auto-Claiming](#61-seat-based-license-keys--domain-auto-claiming)
   - [6.2 Bulk CSV Student Onboarding & Classroom Provisioning](#62-bulk-csv-student-onboarding--classroom-provisioning)
   - [6.3 PO / NEFT / RTGS Bank Transfer & Online Checkout Workflow](#63-po--neft--rtgs-bank-transfer-workflow-alongside-online-checkout)
7. [Production Rollout & Testing Checklist](#7-production-rollout--testing-checklist)

---

## 1. Codebase Alignment & Current Monetization Gaps

An inspection of the active service boundaries highlights five gaps that must be closed before enabling paid subscriptions or metered free tiers:

| Component | Current State in Repository | Required Billing / Entitlement Change |
| :--- | :--- | :--- |
| **Auth & Identity** (`backend/src/index.ts:37`) | Hardcodes `const DUMMY_USER_ID = "Dummy"` for all `/api/projects*` and `api_logs` operations. | Enforce Firebase Auth (`admin.auth().verifyIdToken()`) on all AI, project persistence, and billing endpoints; replace `DUMMY_USER_ID` with `req.user.uid`. |
| **Express Body Parsing** (`backend/src/index.ts:34`) | Globally registers `app.use(express.json({ limit: '10mb' }))` with no `verify` raw-buffer hook. | Preserve `req.rawBody` (or mount `express.raw({ type: 'application/json' })` before `express.json()`) so Razorpay and Stripe/MoR HMAC signatures can be verified against exact raw bytes. |
| **AI Routes** (`backend/src/index.ts:149-211`) | Routes such as `/api/checkProjectFeasibility`, `/api/getUnifiedProjectInfo`, `/api/getArduinoUnifiedProjectInfo`, `/api/getProjectScaffoldForPi`, `/api/getProjectScaffoldForArduino`, and `/api/evaluateChallengeSolution` invoke `getAIProvider()` unconditionally without quota checks. | Gate `handleAIRequest` and `/api/checkProjectFeasibility` behind `requireAuth` + `enforceQuota('ai_prompt')` backed by `usage_counters/{uid}_{YYYYMM}`. |
| **Direct Browser-to-Compiler Calls** (`services/hardwareCompilerService.ts:6-7,239-282`) | Browser calls `HARDWARE_COMPILER_BASE_URL` (`https://hardware-compiler-service-17998072712.asia-south1.run.app`) directly for `/api/v1/compile/{board_id}` and `/api/v1/validate/raspberry-pi` with no auth header. | Issue short-lived HMAC/JWT compile tokens (`X-Compile-Token`) from `unified-backend` after quota deduction, and verify them in `hardware-compiler-service/app/main.py` (or proxy via `unified-backend`). |
| **Client API Helper** (`services/apiService.ts:5-25`) | `callApi` sends unauthenticated JSON requests to `http://localhost:3001/api/*`. | Externalize `VITE_BACKEND_URL`, attach `Authorization: Bearer <firebaseIdToken>`, and handle HTTP `402` (`UPGRADE_REQUIRED`) / `429` (`QUOTA_EXCEEDED`) responses to trigger the upgrade modal. |

---

## 2. Gateway Selection & Merchant-of-Record (MoR) Trade-Off Analysis

Because the platform serves both price-sensitive Indian students/schools (INR ₹199/mo B2C, ₹24,999–₹49,999/yr ATL/school packs) and global K-12/maker markets (USD $8–$10/mo B2C, $1,200/yr classroom licenses), **no single payment gateway handles both markets cleanly**. A dual-rail architecture is required.

### 2.1 India Domestic (INR): Razorpay, RBI e-Mandate & 18% GST

**Recommended India Gateway: Razorpay** (Subscriptions + Payment Links + Smart Collect Virtual Accounts + GST Invoices).

#### Why Razorpay for India
- **UPI & UPI Autopay Dominance**: Supports GPay, PhonePe, Paytm, BHIM, and Cred via UPI Intent (mobile) and Dynamic QR (desktop browser), which accounts for >75% of Indian EdTech/student transactions.
- **RuPay, Domestic Cards, NetBanking & Wallets**: Required for teachers/parents without credit cards or using corporate NetBanking (SBI, HDFC, ICICI, Axis) for school purchases.
- **Razorpay Smart Collect**: Generates dedicated per-invoice virtual bank account numbers (for NEFT/RTGS/IMPS) with automatic UTR matching via webhook—critical for B2B school/college bank transfers.

#### Practical RBI e-Mandate & UPI Autopay Rules
Under the **Reserve Bank of India (RBI) Master Direction on Processing of e-Mandate for Recurring Transactions**, automated recurring debits in India face strict compliance rules that directly dictate product pricing and UX:

1. **₹15,000 Additional Factor of Authentication (AFA) Cap**:
   - **Rule**: Silent recurring auto-debit (without OTP/UPI PIN at renewal) is permitted **only up to ₹15,000 per transaction** for SaaS/EdTech/digital subscriptions. *(Note: RBI's higher ₹1,00,000 AFA limit applies strictly to Mutual Funds, Insurance, and Credit Card bill payments—not EdTech SaaS.)*
   - **Impact on Pricing**:
     - **Student/Maker Pro (₹199/mo or ₹1,499/yr)**: Well below ₹15,000 → eligible for frictionless **UPI Autopay / Card e-Mandate** renewals.
     - **School / ATL Annual Pack (₹24,999 – ₹49,999/yr)**: Exceeds ₹15,000 → **cannot** renew silently via e-Mandate. Configure these as **One-Time Razorpay Payment Links / Annual Invoices / NEFT-RTGS** with automated 30-day & 7-day email renewal links requiring explicit checkout/approval.
2. **Mandatory 24-Hour Pre-Debit Notification**:
   - **Rule**: The issuing bank/PSP must send an SMS/email notification to the customer **at least 24 hours before** each recurring debit, giving the user an opt-out/pause link.
   - **Implementation**: Use **Razorpay Subscriptions API** (`POST /v1/subscriptions` linked to `plan_id`) rather than custom token-charging loops. Razorpay and the NPCI/card network automatically dispatch the 24-hour pre-debit notification and schedule the debit (`charge_at`) after the notification window clears. Do **not** promise instant minute-level billing retries in India; RBI mandate cycles have a 24h–48h debit window.
3. **Recurring Subscription State Machine**:
   Align `subscriptions/{uid}.status` with Razorpay's exact lifecycle:
   ```mermaid
   stateDiagram-v2
       [*] --> created: POST /v1/subscriptions
       created --> authenticated: First UPI PIN / 3DS Mandate Auth
       authenticated --> active: First invoice paid (subscription.activated)
       active --> active: Monthly/Annual renewal paid (subscription.charged)
       active --> pending: Renewal debit failed / awaiting 24h retry (subscription.pending)
       pending --> active: Retry debit succeeded
       pending --> halted: Max retries exhausted (subscription.halted -> downgrade to Free)
       active --> paused: User paused mandate (subscription.paused)
       paused --> active: User resumed (subscription.resumed)
       active --> cancelled: Cancelled at period end or immediately (subscription.cancelled)
       active --> completed: Fixed billing cycles finished (subscription.completed)
   ```
   - **Entitlement Rule**: Grant Pro access on `subscription.authenticated` / `subscription.activated` (or `invoice.paid`). Keep Pro active during `pending` for a **3-day grace period** (since UPI Autopay retries take 24–48h), and revoke to `free` on `subscription.halted`, `subscription.cancelled` (past `currentPeriodEnd`), or `subscription.completed`.

#### 18% GST & B2B Input Tax Credit (ITC) Rules
- **SAC Code & Tax Rate**: Cloud-hosted software / SaaS subscriptions (browser IDE, AI hardware scaffolding, cloud compiler access) fall under **SAC 998314** (*Information technology design and development services / Software-as-a-Service*) at **18% GST**. *(Consult a Chartered Accountant before launch if bundling live cohort instruction, which can map to SAC 999293).*
- **Tax Split by Place of Supply**:
  - **Intra-state** (Customer billing state == Company GST registration state, e.g., Karnataka `29` → Karnataka `29`): **9% CGST + 9% SGST**.
  - **Inter-state** (Customer billing state != Company state): **18% IGST**.
  - **Exports (Non-India USD/EUR/GBP sales)**: **0% GST (Zero-Rated Supply)** when exported under a **Letter of Undertaking (LUT)** filed on the GST portal, provided inward forex settles cleanly (e.g., via MoR payout + e-FIRA).
- **Pricing Display**: In India, B2C prices (₹199/mo) are normally displayed **inclusive of 18% GST** (₹168.64 base + ₹30.36 GST), while B2B school/college packs (₹24,999/yr + 18% GST = ₹29,498.82) are quoted **exclusive of GST** so institutions can claim **18% Input Tax Credit (ITC)**.
- **B2B GSTIN Validation & Invoice Fields**:
  - Collect optional **15-character GSTIN** (validate regex `^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$` + Luhn/mod-36 checksum) and Legal Entity Name at B2B checkout.
  - Note: The first 2 digits of the GSTIN **override** the Place of Supply state code for CGST+SGST vs. IGST calculation.
  - Every tax invoice PDF must include: Company GSTIN, Legal Name, Invoice Serial No., Invoice Date, Customer Legal Name + GSTIN, Place of Supply (State + Code), SAC `998314`, Taxable Value, CGST/SGST or IGST breakup, and total amount. (If annual turnover exceeds the mandatory GST e-Invoicing threshold—currently ₹5 Cr—integrate IRP/NIC IRN & QR code generation via ClearTax/Zoho Books/Razorpay.)

---

### 2.2 Global Markets (USD/EUR/GBP): Stripe vs. Merchant of Record

For international customers outside India, an Indian software business faces two distinct operational models: **Direct Processor (Stripe)** vs. **Merchant of Record (MoR — Paddle, Lemon Squeezy, or Dodo Payments)**.

| Dimension | Stripe (Direct Payment Processor) | Paddle (Established MoR) | Lemon Squeezy (MoR) | Dodo Payments (India-Friendly MoR) |
| :--- | :--- | :--- | :--- | :--- |
| **Legal Seller on Invoice** | **Your Entity** (Indian Pvt Ltd or US Subsidiary) | **Paddle.com Market Ltd** | **Lemon Squeezy LLC** (Stripe-owned) | **Dodo Payments** |
| **Global Sales Tax / EU VAT / UK VAT / US State Nexus** | **You** must register, collect, file, and remit across 50+ US states (once nexus thresholds hit) + EU VAT OSS + UK/AU/CA GST (or pay extra for Stripe Tax + local filings). | **100% handled by Paddle** (calculates, collects, files & remits globally). | **100% handled by Lemon Squeezy**. | **100% handled by Dodo Payments**. |
| **India Entity Onboarding & Forex Compliance (FEMA / e-FIRA)** | **High friction.** Stripe India has historically been invite-only for new merchants and imposes strict cross-border/RBIPa-CB documentation per export transaction (or requires incorporating a US Delaware C-Corp via Stripe Atlas + intercompany transfer pricing). | **Clean.** Paddle settles net revenue to your Indian current account via wire/Wise/Payoneer as a single B2B export payout, simplifying e-FIRA/FIRC documentation. | **Clean**, though payout options to India (USD wire / PayPal / Wise) carry FX spread and stricter creator-centric underwriting for B2B invoices. | **Purpose-built for India.** Fast KYC for Indian Pvt Ltd/LLP/Sole Prop, native INR or USD settlement to Indian bank accounts with automated e-FIRA support. |
| **Payment Methods** | Cards, Apple Pay, Google Pay, Link, ACH Direct Debit, SEPA. | Cards, Apple Pay, Google Pay, PayPal, SEPA, Wire/ACH (Paddle Invoicing for B2B). | Cards, Apple Pay, Google Pay, PayPal. | Cards, Apple Pay, Google Pay, regional wallets. |
| **Fee Structure (Typical)** | ~2.9% + $0.30 (US domestic) + 1.5% intl card + 1%–2% FX conversion + 0.5% Stripe Billing + 0.5% Stripe Tax (~5.4%–6.4% effective from India). | **5% + $0.50** all-inclusive (covers tax filing, PayPal, FX, chargebacks). | **5% + $0.50** (+1.5% international/PayPal surcharges in some tiers). | **~4%–5% + $0.40** all-inclusive (India-optimized FX & payout). |
| **B2B School District / PO Support** | **Best-in-class** (Stripe Invoicing, ACH, W-9, Net-30 terms, Tax-exempt certificate uploads). | **Strong** (Paddle Invoicing supports wire/ACH, PO numbers, and tax-exempt VAT/EIN certificates). | **Weak** (tailored to indie B2C digital products; limited Net-30/PO B2B invoicing). | **Moderate** (strong for B2C/SMB SaaS; growing B2B invoicing). |
| **Chargeback Liability** | **You** bear dispute fees ($15/dispute) and fraud management. | **Paddle** absorbs fraud & chargeback handling. | **Lemon Squeezy** absorbs fraud & chargeback handling. | **Dodo** handles dispute operations. |

---

### 2.3 Phase 1 vs. Phase 2 Recommendation

| Phase | Target Scale | Recommended Stack | Rationale |
| :--- | :--- | :--- | :--- |
| **Phase 1 (Launch → ~$50k MRR)** | 0 to 1,000+ paid B2C users & early global classrooms | **India (INR):** **Razorpay**<br>**Global (USD/EUR/GBP):** **Paddle** *(primary recommendation)* or **Dodo Payments** *(if fast India sole-prop/startup onboarding is prioritized)* | Eliminates US/EU/UK VAT registration overhead, avoids Stripe India cross-border bottlenecks, gives instant PayPal + Apple Pay + global tax compliance, and produces clean monthly export settlements with straightforward e-FIRA reconciliation for GST LUT zero-rating. |
| **Phase 2 ($50k+ MRR / US School Districts)** | US K-12 school districts, $1,200–$15,000/yr B2B contracts, US entity formed | **India (INR):** **Razorpay**<br>**Global B2C:** Keep **Paddle**<br>**Global Enterprise / US School Districts:** **Stripe** (via US LLC/C-Corp + Stripe Invoicing + ACH + Stripe Tax) | US K-12 procurement departments routinely require a **W-9**, **ACH/Check Net-30 invoicing**, and **State Sales Tax Exemption Certificates** directly with the vendor. Adding Stripe on a US subsidiary for B2B Enterprise recovers ~1.5%–2% in MoR fees on large annual contracts while keeping Paddle for self-serve B2C global traffic. |

> **Implementation Strategy**: Design the webhook and entitlement layer in `backend/src/` around a **provider-agnostic internal entitlement model** (`subscriptions/{uid}` + `payment_events/{eventId}`) with dedicated adapters (`razorpayAdapter`, `morAdapter`, `stripeAdapter`). That way switching or adding Stripe in Phase 2 requires **zero** frontend entitlement changes and zero Firestore schema migrations.

---

## 3. Unified Billing Architecture & Geo-Routing

### 3.1 Geo-Routing & Currency Selection

Geo-routing ensures Indian users see PPP-adjusted **INR (₹)** via Razorpay (UPI/RuPay), while international users see **USD ($)** / **EUR (€)** / **GBP (£)** via the Global MoR (or Stripe).

#### Country Detection Priority Chain (in `backend/src/index.ts`)
1. **Explicit User Currency Preference (Validated)**: User toggles `INR (₹)` vs `USD ($)` in the pricing modal (persisted in `localStorage` and passed to `POST /api/billing/checkout`).
2. **Edge / Proxy Headers** (read server-side on `GET /api/billing/config` and `POST /api/billing/checkout`):
   - `CF-IPCountry` (if fronted by Cloudflare DNS/CDN) — 2-letter ISO 3166-1 alpha-2 code (e.g., `IN`, `US`, `GB`, `DE`).
   - `X-AppEngine-Country` or `X-Client-Country` (if fronted by GCP External Application Load Balancer + Cloud Armor custom request header `{client_region_subdivision}` / `origin_region` or Firebase Hosting header).
   - `Accept-Language` fallback only if no IP country header exists (e.g., `en-IN`, `hi-IN` → hint `INR`, never authoritative alone).
3. **Anti-Arbitrage Guardrail**:
   - Because India Pro pricing (₹199/mo ≈ $2.35) is ~75% cheaper than Global Pro ($8–$10/mo), do **not** allow non-Indian cards/accounts to check out in INR purely by clicking a currency toggle:
     - **Razorpay INR Checkout**: Enable Razorpay's domestic-only/INR restriction or validate `payment.international === false` (reject non-Indian BIN cards on India-PPP plans unless the user holds a verified Indian phone/UPI handle).
     - **Global MoR / Stripe**: Force USD/EUR/GBP when `country !== 'IN'`.

#### Routing Matrix

| Detected Country / Currency | Checkout Provider | Supported Payment Methods | Tax Engine |
| :--- | :--- | :--- | :--- |
| `IN` / `INR` (B2C Pro) | **Razorpay Subscriptions** | UPI, UPI Autopay (≤₹15k), RuPay, Visa/MC India, NetBanking | 18% GST (CGST+SGST or IGST) included in ₹199 / ₹1,499 |
| `IN` / `INR` (B2B School / ATL) | **Razorpay Payment Link / Smart Collect** | NetBanking, Corporate Card, NEFT/RTGS Virtual Account, PO Invoice | +18% GST on ₹24,999–₹49,999; GSTIN ITC invoice |
| Non-`IN` / `USD`, `EUR`, `GBP` (Phase 1) | **Paddle / Dodo MoR** | Global Cards, Apple Pay, Google Pay, PayPal, Wire/ACH | MoR-calculated VAT / Sales Tax at checkout |
| Non-`IN` / `USD` B2B (Phase 2) | **Stripe Billing + Invoicing** | Cards, ACH Direct Debit, Wire, Net-30 PO | Stripe Tax / Tax-Exemption Certificates |

---

### 3.2 Sequence Diagrams

#### A. Geo-Routed Checkout & Idempotent Webhook Activation

```mermaid
sequenceDiagram
    autonumber
    actor User as Browser SPA (React)
    participant API as Cloud Run: unified-backend
    participant GW as Razorpay (IN) / MoR or Stripe (Global)
    participant DB as Cloud Firestore

    User->>API: GET /api/billing/pricing (Headers: CF-IPCountry / X-Client-Country, Auth Bearer)
    API->>DB: Read plans collection + user's subscriptions/{uid} + usage_counters/{uid}_{YYYYMM}
    API-->>User: { country: "IN", currency: "INR", provider: "razorpay", plans: [...] }

    User->>API: POST /api/billing/checkout { planId: "pro_monthly", currency: "INR", gstin?: "..." }
    API->>API: Verify Firebase ID Token -> uid, validate geo/currency rules
    alt provider == "razorpay"
        API->>GW: razorpay.subscriptions.create({ plan_id, total_count, notes: { uid, planId } })
        GW-->>API: { id: "sub_xxx", short_url }
        API-->>User: { provider: "razorpay", subscriptionId: "sub_xxx", keyId }
        User->>GW: Open Razorpay Checkout Modal (UPI Autopay / Card)
    else provider == "mor" or "stripe"
        API->>GW: Create Checkout Session / Transaction { custom_data: { uid, planId } }
        GW-->>API: { checkoutUrl }
        User->>GW: Complete Hosted / Overlay Checkout
    end

    GW-->>User: Client success callback (optimistic "Activating..." UI state)
    GW->>API: POST /api/webhooks/razorpay (or /stripe, /paddle) + Signature Header
    API->>API: Verify Raw-Body HMAC-SHA256 / Stripe Signature (timingSafeEqual)
    API->>DB: Run Transaction: Check payment_events/{eventId} does not exist
    API->>DB: Write payment_events/{eventId} (status: "processed")
    API->>DB: Upsert subscriptions/{uid} (status: "active", entitlements, periodEnd)
    API-->>GW: HTTP 200 OK { received: true }
    User->>API: Poll or Firestore onSnapshot -> sees Pro entitlements unlocked
```

#### B. Quota Enforcement & Signed Compile Token Flow

This flow solves the critical bypass vector in `services/hardwareCompilerService.ts` and `hardware-compiler-service/app/main.py` without routing heavy base64 firmware payloads through `unified-backend`.

```mermaid
sequenceDiagram
    autonumber
    actor User as Browser SPA (HardwareBurnPanel / Monaco)
    participant BE as Cloud Run: unified-backend
    participant DB as Cloud Firestore
    participant HC as Cloud Run: hardware-compiler-service

    User->>BE: POST /api/compiler/authorize { boardId: "esp32", action: "compile" }
    BE->>BE: Verify Firebase ID Token -> uid
    BE->>DB: Transaction: Read subscriptions/{uid} & usage_counters/{uid}_{YYYYMM}
    alt Quota Exceeded (e.g., Free user >= 15 burns/mo)
        DB-->>BE: compilerBurnsUsed >= limit
        BE-->>User: HTTP 402 { code: "QUOTA_EXCEEDED", metric: "compiler_burn", upgradeUrl }
    else Quota Available
        BE->>DB: Atomic Increment usage_counters/{uid}_{YYYYMM}.compilerBurnsUsed += 1
        BE->>BE: Sign short-lived JWT/HMAC token (exp: +60s, uid, boardId, jti)
        BE-->>User: HTTP 200 { compileToken: "eyJ...", expiresAt }
        User->>HC: POST /api/v1/compile/esp32 (Header: X-Compile-Token, Body: { code, board })
        HC->>HC: FastAPI Dependency verifies HMAC/JWT signature + exp + boardId match
        alt Invalid / Expired / Missing Token
            HC-->>User: HTTP 401/403 { detail: "Valid X-Compile-Token required" }
        else Valid Token
            HC->>HC: Run arduino-cli -> generate .bin / .hex + SHA-256
            HC-->>User: HTTP 200 CompileResponse (Base64 binary + flashingConfig)
            User->>User: Flash physical board via Browser Web Serial API
        end
    end
```

---

## 4. Firestore Billing & Entitlement Schema

### 4.1 Collections Specification

All five billing collections live in the existing **Cloud Firestore (Native Mode)** database (`asia-south1`) alongside `projects` and `api_logs`.

#### 1. `plans/{planId}`
Catalog of subscription tiers and monthly quotas. Seeded via admin script/Terraform and cached in-memory by `unified-backend` for 5 minutes.

```typescript
export interface PlanDocument {
  planId: 'free' | 'pro_monthly' | 'pro_annual' | 'school_50' | 'school_100';
  name: string;
  tier: 'free' | 'pro' | 'school';
  billingCycle: 'none' | 'monthly' | 'annual';
  pricing: {
    INR: { amountPaise: number; taxInclusive: boolean; razorpayPlanId?: string }; // e.g., 19900 paise = ₹199
    USD: { amountCents: number; paddlePriceId?: string; stripePriceId?: string }; // e.g., 900 cents = $9.00
  };
  quotas: {
    aiPromptsPerMonth: number;     // e.g., Free: 20, Pro: 500, School Seat: 500
    compilerBurnsPerMonth: number; // e.g., Free: 15, Pro: 300, School Seat: 300
    savedProjectsLimit: number;    // e.g., Free: 3, Pro: -1 (unlimited)
    customBoardsAllowed: boolean;
  };
  seatsIncluded: number;           // 1 for B2C; 50 or 100 for school packs
  active: boolean;
}
```

**Recommended Launch Quota Matrix** (protects Vertex AI & Cloud Run compiler margins against free-tier abuse):

| Plan | Price (India INR) | Price (Global USD) | AI Prompts / Mo | Compiler Burns / Mo | Saved Projects |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `free` | ₹0 | $0 | 20 | 15 | 3 |
| `pro_monthly` | ₹199/mo *(incl. GST)* | $9/mo | 500 | 300 | Unlimited |
| `pro_annual` | ₹1,499/yr *(incl. GST)* | $79/yr | 500 | 300 | Unlimited |
| `school_50` | ₹24,999/yr *(+18% GST)* | $1,200/yr | 500 / seat | 300 / seat | Unlimited |
| `school_100` | ₹44,999/yr *(+18% GST)* | $2,100/yr | 500 / seat | 300 / seat | Unlimited |

#### 2. `subscriptions/{uid}`
Authoritative entitlement record per Firebase Auth `uid`. Written **only** by `unified-backend` (webhooks, B2B seat redemption, or admin verification).

```typescript
export interface UserSubscriptionDocument {
  uid: string;
  planId: 'free' | 'pro_monthly' | 'pro_annual' | 'school_seat';
  tier: 'free' | 'pro' | 'school';
  status: 'active' | 'authenticated' | 'pending' | 'past_due' | 'halted' | 'paused' | 'cancelled' | 'expired';
  provider: 'none' | 'razorpay' | 'paddle' | 'dodo' | 'stripe' | 'school_license';
  providerSubscriptionId?: string;
  providerCustomerId?: string;
  currency?: 'INR' | 'USD' | 'EUR' | 'GBP';
  orgId?: string; // Set when entitlement comes from school_licenses/{orgId}
  entitlements: {
    aiPromptsPerMonth: number;
    compilerBurnsPerMonth: number;
    savedProjectsLimit: number;
    customBoardsAllowed: boolean;
  };
  currentPeriodStart: FirebaseFirestore.Timestamp;
  currentPeriodEnd: FirebaseFirestore.Timestamp;
  gracePeriodUntil?: FirebaseFirestore.Timestamp; // +3 days for UPI Autopay 'pending' retries
  cancelAtPeriodEnd: boolean;
  updatedAt: FirebaseFirestore.Timestamp;
}
```

#### 3. `school_licenses/{orgId}`
Represents an Indian ATL Lab, CBSE/ICSE school, college department, or global school tenant.

```typescript
export interface SchoolLicenseDocument {
  orgId: string;
  orgName: string;                   // e.g., "KV Sector 8 R.K. Puram - ATL Lab"
  orgType: 'atl_school' | 'k12_school' | 'college' | 'academy';
  country: string;                   // 'IN', 'US', 'GB', etc.
  billingDetails: {
    contactName: string;
    contactEmail: string;
    phone: string;
    address: string;
    stateCode?: string;              // '07' (Delhi), '29' (Karnataka), etc.
    gstin?: string;                  // 15-char Indian GSTIN for B2B ITC
  };
  planId: 'school_50' | 'school_100' | 'school_custom';
  seatLimit: number;                 // e.g., 50 or 100
  seatsUsed: number;                 // Maintained atomically via FieldValue.increment / Transaction
  licenseKey: string;                // e.g., "ATL-2026-KV08-9X4M" (hashed or unique-indexed)
  allowedDomains: string[];          // e.g., ["kvdelhi.edu.in"] for zero-friction Google SSO auto-join
  adminUids: string[];               // Teachers / ATL mentors allowed to manage seats & CSV imports
  payment: {
    method: 'razorpay_online' | 'razorpay_smart_collect' | 'neft_rtgs_po' | 'stripe_invoice' | 'paddle_invoice';
    status: 'quote_requested' | 'proforma_issued' | 'provisional_active' | 'paid' | 'expired';
    poNumber?: string;
    poDocumentUrl?: string;          // GCS signed/private path
    razorpayPaymentLinkId?: string;
    virtualAccountId?: string;       // Razorpay Smart Collect VA ID
    utrNumber?: string;              // Bank NEFT/RTGS UTR reference
    invoiceNumber?: string;          // e.g., "INV-FY26-00412"
    taxableAmountPaise: number;
    gstAmountPaise: number;          // 18% IGST or 9% CGST + 9% SGST
    totalAmountPaise: number;
  };
  validFrom: FirebaseFirestore.Timestamp;
  validUntil: FirebaseFirestore.Timestamp;
  createdAt: FirebaseFirestore.Timestamp;
  updatedAt: FirebaseFirestore.Timestamp;
}
```
- **Subcollection `school_licenses/{orgId}/seats/{uid}`**: `{ uid, email, displayName, rollNumber, batch, assignedAt, assignedBy }` — prevents bloating the parent org doc if an enterprise college licenses 1,000+ seats.
- **Subcollection `school_licenses/{orgId}/invites/{emailHash}`**: `{ email, name, rollNumber, batch, status: 'pending' | 'claimed', invitedAt }` — populated by bulk CSV import.

#### 4. `payment_events/{eventId}`
Immutable idempotency ledger keyed by provider event ID (e.g., `rzp_evt_...`, `evt_...` for Stripe, `evt_...` for Paddle). Prevents double-charging, duplicate extensions, or race conditions on webhook retries.

```typescript
export interface PaymentEventDocument {
  eventId: string; // Document ID: `${provider}_${rawEventId}`
  provider: 'razorpay' | 'stripe' | 'paddle' | 'dodo';
  eventType: string; // e.g., "subscription.charged", "invoice.paid"
  uid?: string;
  orgId?: string;
  signatureVerified: boolean;
  payloadHash: string; // SHA-256 of raw request body
  status: 'processed' | 'ignored' | 'failed';
  errorMessage?: string;
  receivedAt: FirebaseFirestore.Timestamp;
  processedAt: FirebaseFirestore.Timestamp;
}
```

#### 5. `usage_counters/{uid}_{YYYYMM}`
Monthly atomic usage counter partitioned by user and UTC calendar month (`YYYYMM`, e.g., `abc123_202612`). Using `{uid}_{YYYYMM}` eliminates the need for monthly cron resets across all users—a new month naturally starts at zero.

```typescript
export interface UsageCounterDocument {
  uid: string;
  period: string; // "202612"
  aiPromptsUsed: number;
  aiInputTokens: number;
  aiOutputTokens: number;
  compilerBurnsUsed: number;
  piValidationsUsed: number;
  lastActionAt: FirebaseFirestore.Timestamp;
  tierSnapshot: 'free' | 'pro' | 'school';
}
```

---

### 4.2 Firestore Security Rules & Composite Indexes

Client browsers must **never** write directly to `subscriptions`, `school_licenses`, `payment_events`, or `usage_counters`. Only `unified-backend` (via Firebase Admin SDK) writes to these collections.

```javascript
// firestore.rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /plans/{planId} {
      allow read: if true;
      allow write: if false; // Admin SDK only
    }

    match /subscriptions/{uid} {
      allow read: if request.auth != null && request.auth.uid == uid;
      allow write: if false; // Webhooks / Backend Admin SDK only
    }

    match /usage_counters/{counterId} {
      allow read: if request.auth != null && counterId.matches('^' + request.auth.uid + '_[0-9]{6}$');
      allow write: if false; // Backend Admin SDK transactions only
    }

    match /school_licenses/{orgId} {
      allow read: if request.auth != null && request.auth.uid in resource.data.adminUids;
      allow write: if false; // Backend Admin SDK only
    }

    match /payment_events/{eventId} {
      allow read, write: if false; // Internal audit/idempotency ledger only
    }
  }
}
```

**Recommended Composite Indexes (`firestore.indexes.json`)**:
- `school_licenses`: `licenseKey` (ASC) — fast lookup during student key redemption.
- `school_licenses`: `allowedDomains` (ARRAY_CONTAINS) + `payment.status` (ASC) — auto-claiming seats on Google Workspace domain sign-in.
- `subscriptions`: `orgId` (ASC) + `status` (ASC) — listing active seats or bulk revoking an expired school license.

---

## 5. Webhook & Entitlement Enforcement Implementation

### 5.1 Required Dependencies (`backend/package.json` & `hardware-compiler-service/requirements.txt`)

In [`backend/package.json`](../backend/package.json), add the official SDKs, rate limiter, and payload validator:
```bash
cd backend
npm install razorpay stripe express-rate-limit zod
npm install --save-dev @types/node
```
*(No extra JWT library is needed if using compact HMAC-SHA256 tokens via Node's built-in `crypto` module, or install `jsonwebtoken` + `@types/jsonwebtoken` if you prefer standard JWTs.)*

In [`hardware-compiler-service/requirements.txt`](../hardware-compiler-service/requirements.txt), no new packages are strictly required when verifying HMAC-SHA256 compile tokens using Python's standard library (`hmac`, `hashlib`, `base64`, `json`, `time`), keeping the Docker image lean.

---

### 5.2 Raw-Body HMAC Signature Verification in `backend/src/index.ts`

In [`backend/src/index.ts:34`](../backend/src/index.ts#L34), Express currently runs `app.use(express.json({ limit: '10mb' }))` globally. **You must capture the exact raw UTF-8 buffer before `express.json()` parses it**, because `JSON.stringify(req.body)` changes whitespace/key ordering and causes Razorpay/Stripe HMAC verification to fail.

Add a `verify` callback to `express.json()` (or mount webhook routes with `express.raw({ type: 'application/json' })` *before* `app.use(express.json(...))`), and compare signatures using `crypto.timingSafeEqual`:

```typescript
// backend/src/index.ts (Middleware Setup)
import crypto from 'crypto';
import express, { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

// Capture rawBody on webhook paths while still parsing JSON cleanly
app.use(
  express.json({
    limit: '10mb',
    verify: (req: RawBodyRequest, _res, buf) => {
      if (req.originalUrl.startsWith('/api/webhooks/')) {
        req.rawBody = buf;
      }
    },
  })
);
```

#### Razorpay Webhook Verification (`POST /api/webhooks/razorpay`)
Razorpay signs the exact raw JSON body using HMAC-SHA256 with your `RAZORPAY_WEBHOOK_SECRET` and sends the hex digest in the `x-razorpay-signature` header and a unique delivery ID in `x-razorpay-event-id`.

```typescript
// backend/src/routes/webhooks.ts
function verifyRazorpaySignature(rawBody: Buffer, signature: string, secret: string): boolean {
  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

app.post('/api/webhooks/razorpay', async (req: RawBodyRequest, res: Response) => {
  const signature = req.header('x-razorpay-signature');
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!req.rawBody || !signature || !webhookSecret) {
    return res.status(400).json({ error: 'Missing raw body, signature header, or webhook secret.' });
  }

  if (!verifyRazorpaySignature(req.rawBody, signature, webhookSecret)) {
    console.warn('Rejected invalid Razorpay webhook signature');
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const event = req.body;
  const rawEventId = req.header('x-razorpay-event-id') || `${event.event}_${event.created_at}`;
  const eventId = `razorpay_${rawEventId}`;

  try {
    await processIdempotentPaymentEvent({
      eventId,
      provider: 'razorpay',
      eventType: event.event,
      rawBody: req.rawBody,
      payload: event,
    });
    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Razorpay webhook processing failed:', err);
    // Return 500 only on transient DB failure so Razorpay retries with exponential backoff
    return res.status(500).json({ error: 'Webhook processing error.' });
  }
});
```

#### Stripe Webhook Verification (`POST /api/webhooks/stripe`)
Use the official `stripe.webhooks.constructEvent()` helper, which performs timestamp tolerance checks (preventing replay attacks) and constant-time HMAC verification against `stripe-signature`:

```typescript
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2024-11-20.acacia' as any,
});

app.post('/api/webhooks/stripe', async (req: RawBodyRequest, res: Response) => {
  const signature = req.header('stripe-signature');
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!req.rawBody || !signature || !webhookSecret) {
    return res.status(400).json({ error: 'Missing raw body or Stripe signature.' });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.rawBody, signature, webhookSecret);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid signature';
    console.warn(`Rejected invalid Stripe webhook signature: ${msg}`);
    return res.status(400).send(`Webhook Error: ${msg}`);
  }

  try {
    await processIdempotentPaymentEvent({
      eventId: `stripe_${event.id}`,
      provider: 'stripe',
      eventType: event.type,
      rawBody: req.rawBody,
      payload: event,
    });
    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Stripe webhook processing failed:', err);
    return res.status(500).json({ error: 'Webhook processing error.' });
  }
});
```

> **Note for Phase 1 MoR (Paddle / Dodo)**: Paddle sends `Paddle-Signature` (`ts=...;h1=...`, signing `${ts}:${rawBody}` with HMAC-SHA256) and Dodo Payments follows the Standard Webhooks spec (`webhook-id`, `webhook-timestamp`, `webhook-signature`). Both require the exact same `req.rawBody` capture shown above.

---

### 5.3 Idempotent Webhook Processing Pattern

Payment gateways guarantee **at-least-once** delivery. Wrapping the `payment_events/{eventId}` check and the `subscriptions/{uid}` (or `school_licenses/{orgId}`) update inside a single `db.runTransaction(...)` guarantees **exactly-once** state mutation:

```typescript
async function processIdempotentPaymentEvent(input: {
  eventId: string;
  provider: 'razorpay' | 'stripe' | 'paddle' | 'dodo';
  eventType: string;
  rawBody: Buffer;
  payload: any;
}) {
  if (!db) throw new Error('Firestore not initialized');

  const eventRef = db.collection('payment_events').doc(input.eventId);
  const payloadHash = crypto.createHash('sha256').update(input.rawBody).digest('hex');

  await db.runTransaction(async (tx) => {
    const existingEvent = await tx.get(eventRef);
    if (existingEvent.exists) {
      // Idempotent short-circuit: already processed
      return;
    }

    // 1. Resolve target uid/orgId & target subscription state from provider payload
    //    (e.g., Razorpay: payload.payload.subscription.entity.notes.uid)
    const resolution = await resolveProviderEvent(tx, input.provider, input.eventType, input.payload);

    // 2. Apply state mutation to subscriptions/{uid} or school_licenses/{orgId}
    if (resolution?.subscriptionUpdate) {
      const subRef = db.collection('subscriptions').doc(resolution.uid);
      tx.set(subRef, resolution.subscriptionUpdate, { merge: true });
    }
    if (resolution?.schoolLicenseUpdate) {
      const orgRef = db.collection('school_licenses').doc(resolution.orgId);
      tx.set(orgRef, resolution.schoolLicenseUpdate, { merge: true });
    }

    // 3. Record immutable idempotency marker in the same transaction
    tx.create(eventRef, {
      eventId: input.eventId,
      provider: input.provider,
      eventType: input.eventType,
      uid: resolution?.uid || null,
      orgId: resolution?.orgId || null,
      signatureVerified: true,
      payloadHash,
      status: resolution ? 'processed' : 'ignored',
      receivedAt: admin.firestore.FieldValue.serverTimestamp(),
      processedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });
}
```

---

### 5.4 Server-Side AI Quota Middleware (`backend/src/index.ts`)

Currently, `backend/src/index.ts` routes all 13 AI endpoints through `handleAIRequest` (lines 88–146) and `/api/checkProjectFeasibility` (lines 149–199) with `DUMMY_USER_ID`.

To block free-tier users past monthly limits **without race conditions**:
1. Add `requireAuth` middleware using `admin.auth().verifyIdToken(bearerToken)`.
2. Add `enforceQuota(metric: 'ai_prompt' | 'compiler_burn')` middleware that runs a **Firestore transaction** on `subscriptions/{uid}` and `usage_counters/{uid}_{YYYYMM}`:
   - Reads the active entitlement (defaulting to `free` plan limits if no `subscriptions/{uid}` doc exists or `currentPeriodEnd` + grace period has expired).
   - Rejects with **HTTP `402 Payment Required`** and a structured machine-readable error (`{ code: 'QUOTA_EXCEEDED', metric, limit, used, resetAt }`) if `used >= limit`.
   - Atomically increments `aiPromptsUsed` (or `compilerBurnsUsed`) inside the transaction before calling Vertex AI or issuing a compile token.

```typescript
// backend/src/middleware/authAndQuota.ts
import { Request, Response, NextFunction } from 'express';
import * as admin from 'firebase-admin';

export interface AuthenticatedRequest extends Request {
  user?: admin.auth.DecodedIdToken;
}

const FREE_DEFAULTS = {
  tier: 'free' as const,
  aiPromptsPerMonth: 20,
  compilerBurnsPerMonth: 15,
};

export function getCurrentPeriodKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}${m}`; // e.g., "202612"
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.header('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: 'Missing Authorization Bearer token.' });
  }
  try {
    req.user = await admin.auth().verifyIdToken(match[1]);
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

export function enforceQuota(db: admin.firestore.Firestore, metric: 'ai_prompt' | 'compiler_burn') {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: 'Unauthenticated request.' });

    const period = getCurrentPeriodKey();
    const subRef = db.collection('subscriptions').doc(uid);
    const usageRef = db.collection('usage_counters').doc(`${uid}_${period}`);

    try {
      await db.runTransaction(async (tx) => {
        const [subSnap, usageSnap] = await Promise.all([tx.get(subRef), tx.get(usageRef)]);

        let tier: 'free' | 'pro' | 'school' = FREE_DEFAULTS.tier;
        let aiLimit = FREE_DEFAULTS.aiPromptsPerMonth;
        let burnLimit = FREE_DEFAULTS.compilerBurnsPerMonth;

        if (subSnap.exists) {
          const sub = subSnap.data()!;
          const nowMs = Date.now();
          const endMs = sub.gracePeriodUntil?.toMillis?.() || sub.currentPeriodEnd?.toMillis?.() || 0;
          const isEntitledStatus = ['active', 'authenticated', 'pending'].includes(sub.status);
          if (isEntitledStatus && endMs > nowMs && sub.entitlements) {
            tier = sub.tier;
            aiLimit = sub.entitlements.aiPromptsPerMonth;
            burnLimit = sub.entitlements.compilerBurnsPerMonth;
          }
        }

        const usage = usageSnap.exists ? usageSnap.data()! : { aiPromptsUsed: 0, compilerBurnsUsed: 0 };
        const currentUsed = metric === 'ai_prompt' ? (usage.aiPromptsUsed || 0) : (usage.compilerBurnsUsed || 0);
        const limit = metric === 'ai_prompt' ? aiLimit : burnLimit;

        if (limit !== -1 && currentUsed >= limit) {
          const err: any = new Error('Monthly quota exceeded');
          err.statusCode = 402;
          err.payload = {
            code: 'QUOTA_EXCEEDED',
            metric,
            tier,
            used: currentUsed,
            limit,
            period,
          };
          throw err;
        }

        const field = metric === 'ai_prompt' ? 'aiPromptsUsed' : 'compilerBurnsUsed';
        tx.set(
          usageRef,
          {
            uid,
            period,
            tierSnapshot: tier,
            [field]: admin.firestore.FieldValue.increment(1),
            lastActionAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      });

      return next();
    } catch (err: any) {
      if (err?.statusCode === 402) {
        return res.status(402).json(err.payload);
      }
      console.error('Quota transaction failed:', err);
      return res.status(500).json({ error: 'Unable to verify usage quota.' });
    }
  };
}
```

> **Note on AI Failures**: Optionally refund `aiPromptsUsed` (`FieldValue.increment(-1)`) in `handleAIRequest`'s `catch` block if Vertex AI returns a 5xx upstream failure so users are not penalized for provider outages.

---

### 5.5 Protecting `hardware-compiler-service` Against Direct Quota Bypass

Right now, `services/hardwareCompilerService.ts` sends `POST` requests directly from the browser to `https://hardware-compiler-service-17998072712.asia-south1.run.app/api/v1/compile/{board_id}`, and `hardware-compiler-service/app/main.py` accepts any payload without authentication. **If left open, any free-tier user can copy the Cloud Run URL from browser DevTools and run unlimited free C++ compilations directly against your Cloud Run CPU budget.**

#### Pattern A (Recommended): Short-Lived Signed Compile Tokens (`X-Compile-Token`)
Keep the direct Browser → `hardware-compiler-service` upload/download path (preserving low latency and zero double-buffering of `.bin`/`.hex` binaries in `unified-backend`), and keep `compiler-runner-sa` completely isolated with **zero Firestore permissions**:

1. **Shared Secret**: Store a 256-bit random `COMPILER_TOKEN_SECRET` in **Google Cloud Secret Manager** and mount it as an environment variable on **both** `unified-backend` and `hardware-compiler-service`.
2. **Token Minting in `unified-backend`**:
   Expose `POST /api/compiler/authorize` protected by `requireAuth` and `enforceQuota(db, 'compiler_burn')`:
   ```typescript
   // backend/src/index.ts
   app.post(
     '/api/compiler/authorize',
     requireAuth,
     enforceQuota(db, 'compiler_burn'),
     (req: AuthenticatedRequest, res: Response) => {
       const boardId = String(req.body?.boardId || 'arduino-uno');
       const payload = {
         uid: req.user!.uid,
         board: boardId,
         jti: crypto.randomUUID(),
         exp: Math.floor(Date.now() / 1000) + 60, // 60-second validity window
       };
       const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
       const sig = crypto
         .createHmac('sha256', process.env.COMPILER_TOKEN_SECRET!)
         .update(encodedPayload)
         .digest('base64url');

       res.json({
         compileToken: `${encodedPayload}.${sig}`,
         expiresInSeconds: 60,
       });
     }
   );
   ```
3. **Token Verification in `hardware-compiler-service/app/main.py`**:
   Add a lightweight FastAPI dependency (`verify_compile_token`) to `compile_arduino`, `compile_esp8266`, `compile_esp32`, `compile_for_board`, and `compile_generic` (keep `GET /health` and `GET /api/v1/boards` public for Cloud Run probes & board metadata):
   ```python
   # hardware-compiler-service/app/auth.py
   import os, hmac, hashlib, base64, json, time
   from fastapi import Header, HTTPException, status

   COMPILER_TOKEN_SECRET = os.getenv("COMPILER_TOKEN_SECRET", "")

   async def verify_compile_token(x_compile_token: str | None = Header(default=None)):
       if not COMPILER_TOKEN_SECRET:
           # Allow local dev when secret is unset; fail closed in Cloud Run (K_SERVICE)
           if os.getenv("K_SERVICE"):
               raise HTTPException(status_code=500, detail="Compiler token secret not configured")
           return {"uid": "local-dev"}

       if not x_compile_token or "." not in x_compile_token:
           raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing X-Compile-Token")

       try:
           encoded_payload, sig = x_compile_token.split(".", 1)
           expected_sig = base64.urlsafe_b64encode(
               hmac.new(
                   COMPILER_TOKEN_SECRET.encode("utf-8"),
                   encoded_payload.encode("utf-8"),
                   hashlib.sha256,
               ).digest()
           ).decode("utf-8").rstrip("=")

           if not hmac.compare_digest(sig, expected_sig):
               raise ValueError("Signature mismatch")

           padded = encoded_payload + "=" * (-len(encoded_payload) % 4)
           claims = json.loads(base64.urlsafe_b64decode(padded))
           if claims.get("exp", 0) < time.time():
               raise ValueError("Token expired")
           return claims
       except Exception as exc:
           raise HTTPException(
               status_code=status.HTTP_403_FORBIDDEN,
               detail=f"Invalid or expired compile token: {exc}",
           )
   ```
   - **Binding & Anti-Replay**: In `POST /api/v1/compile/{board_id}`, also verify `claims["board"] == board_id` (or alias-resolved ID) so a token minted for one board cannot be reused against another, and keep `exp` at **60 seconds** (or pair with an in-memory/Redis `jti` seen-set per instance if single-use strictness is required).
4. **Client Update (`services/hardwareCompilerService.ts`)**:
   Before calling `${HARDWARE_COMPILER_BASE_URL}/api/v1/compile/${endpointBoard}`, `compileCodeForBoard(boardId, code)` requests `POST /api/compiler/authorize` from `BACKEND_URL` (passing Firebase ID Token) and attaches `'X-Compile-Token': compileToken` to the compiler request. Also update `CORSMiddleware` in `hardware-compiler-service/app/main.py` to allow `X-Compile-Token` in `allow_headers`.

#### Pattern B (Alternative): Backend Proxy + Cloud Run IAM Service-to-Service Auth
If you want `hardware-compiler-service` to have **zero public internet exposure**:
- Remove `allUsers` from `roles/run.invoker` on `hardware-compiler-service` and set `ingress = INGRESS_TRAFFIC_INTERNAL_ONLY` (or IAM-authenticated Cloud Run).
- Grant `backend-runner-sa` the `roles/run.invoker` role on `hardware-compiler-service`.
- Move `compileCodeForBoard` to call `POST /api/compile/:boardId` on `unified-backend`, which verifies quota and forwards the request with an OIDC Identity Token (`google-auth-library`).
- **Trade-off**: Eliminates token-minting code, but doubles network hops, ties up a `unified-backend` Node.js request socket for up to 45s per compile, and requires `unified-backend` timeout (`120s`) ≥ compiler timeout (`60s`). **Pattern A is preferred** for cost and latency; Pattern B is preferred for strict enterprise VPC-only compliance.

---

## 6. B2B School, College & ATL Lab Invoicing & Licensing

Indian schools (10,000+ NITI Aayog Atal Tinkering Labs, CBSE/ICSE schools) and B.Tech colleges rarely purchase ₹24,999–₹49,999/yr packs with a credit card on a self-serve modal. They require **Proforma Invoices**, **Purchase Orders (POs)**, **18% GST Tax Invoices with GSTIN**, **NEFT/RTGS bank transfers**, and **bulk student provisioning**.

### 6.1 Seat-Based License Keys & Domain Auto-Claiming

Each `school_licenses/{orgId}` document supports two low-friction student activation modes:

1. **License Key Redemption (`POST /api/licenses/redeem`)**:
   - Lab admin shares a human-friendly key (e.g., `ATL-2026-KV08-9X4M`) on the classroom projector.
   - Student logs in via Firebase Auth and enters the code.
   - `unified-backend` runs a Firestore transaction:
     - Queries `school_licenses` where `licenseKey == code` and `payment.status in ['paid', 'provisional_active']` and `validUntil > now`.
     - Checks `seatsUsed < seatLimit` (returns HTTP `409` `"All seats in this school license are currently assigned"` if full).
     - Creates `school_licenses/{orgId}/seats/{uid}`, increments `seatsUsed`, and writes `subscriptions/{uid}` with `planId: 'school_seat'`, `tier: 'school'`, `orgId`, `status: 'active'`, `currentPeriodEnd: license.validUntil`.
2. **Google Workspace Domain Auto-Claim (Zero-Code Classroom Onboarding)**:
   - Many schools use Chromebooks with managed Google Workspace domains (e.g., `@dpsdelhi.edu.in`).
   - If `school_licenses/{orgId}.allowedDomains` includes the domain of `req.user.email` (`req.user.email_verified === true`), `POST /api/licenses/auto-claim` automatically assigns an available seat on first sign-in without students typing a license key.
3. **Seat Rotation (`DELETE /api/org/:orgId/seats/:studentUid`)**:
   - At semester end or when a batch graduates, an `adminUid` on `school_licenses/{orgId}` removes inactive students, decrementing `seatsUsed` and reverting those `subscriptions/{studentUid}` documents back to `free`.

---

### 6.2 Bulk CSV Student Onboarding

For teachers who want pre-provisioned rosters before class begins:
- **Endpoint**: `POST /api/org/:orgId/students/import` (requires `req.user.uid in license.adminUids`).
- **CSV Schema** (validated server-side with row-level error report, max 500 rows/upload):
  ```csv
  name,email,roll_number,batch
  Aarav Sharma,aarav.2026@school.edu.in,ECE-014,Class-9-ATL
  Diya Patel,diya.2026@school.edu.in,ECE-015,Class-9-ATL
  ```
- **Provisioning Behavior**:
  1. Do **not** blindly bulk-create passwords in Firebase Auth. Instead, write each row into `school_licenses/{orgId}/invites/{sha256(lowercase(email))}` (rejecting duplicates and validating `activeSeats + pendingInvites <= seatLimit`, or reserving seats cleanly).
  2. Send a clean classroom join email (or let students simply click **"Sign in with Google / Email"** on the app, where `POST /api/licenses/auto-claim` matches their verified email against `invites` and converts it to an active seat).
  3. **COPPA / India DPDP Act Compliance**: Flag `isInstitutionalStudent: true` on `subscriptions/{uid}` for school-provisioned accounts so marketing emails, public community profile indexing, and third-party tracking are disabled by default.

---

### 6.3 PO / NEFT / RTGS Bank Transfer Workflow Alongside Online Checkout

Because ₹24,999–₹49,999 exceeds the ₹15,000 RBI e-Mandate cap and school principals/bursars routinely require a formal **Proforma Invoice** and **NEFT/RTGS** transfer, support dual B2B payment rails:

```mermaid
flowchart TD
    Start["School / ATL Mentor selects School Pack (50 or 100 seats)"] --> Form["Enter Org Name, Address, State Code, Optional 15-digit GSTIN, Optional PO #"]
    Form --> Proforma["POST /api/b2b/proforma-invoice -> Creates school_licenses/{orgId} (status: proforma_issued) + Generates PDF Quote (SAC 998314 + 18% GST)"]

    Proforma --> Choice{"School Payment Choice"}
    Choice -->|"Option A: Instant Online / Smart Collect"| RzpLink["Razorpay Payment Link (NetBanking / Corp Card / Virtual Account NEFT)"]
    RzpLink -->|"Webhook: payment_link.paid / virtual_account.credited"| AutoActive["Auto-activate school_licenses/{orgId} (status: paid) + Issue GST Tax Invoice PDF"]

    Choice -->|"Option B: Manual PO + Bank NEFT/RTGS"| SubmitPO["Upload Signed PO / Enter UTR Reference (POST /api/b2b/submit-utr)"]
    SubmitPO -->|"Optional Classroom Pilot"| Grace["7-Day Provisional Activation (provisional_active) while Finance verifies bank statement"]
    Grace --> AdminVerify["Finance Admin clicks Verify UTR (POST /api/admin/b2b/verify-payment)"]
    AdminVerify --> AutoActive
```

#### Key Implementation Details for B2B India
- **Proforma vs. Tax Invoice Numbering**: Never issue a final GST Tax Invoice number before payment is settled (otherwise you owe 18% GST to the government even if the school cancels the PO). Issue a **`PRO-FY26-XXXX` Proforma Invoice** first, and mint the sequential **`INV-FY26-XXXX` GST Tax Invoice** only upon `paid` transition.
- **Razorpay Smart Collect (Recommended Automation)**: Generate a dedicated Razorpay Virtual Account per `school_licenses/{orgId}`. When the school's accounts department executes an NEFT/RTGS transfer from SBI/PFMS (Public Financial Management System, common for ATL labs), Razorpay fires `virtual_account.credited` with the exact UTR and activates the school license automatically with zero manual reconciliation.
- **Manual Fallback**: Keep `POST /api/b2b/submit-utr` and an admin-only `POST /api/admin/b2b/verify-payment` endpoint (gated by Firebase custom claim `admin === true`) for schools that insist on transferring directly to your company's current account.

---

## 7. Production Rollout & Testing Checklist

Before enabling live charges in production:

- [ ] **Secret Manager Provisioning**: Store `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PADDLE_API_KEY` / `PADDLE_WEBHOOK_SECRET` (or `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`), and `COMPILER_TOKEN_SECRET` in GCP Secret Manager; attach to `unified-backend` (and only `COMPILER_TOKEN_SECRET` to `hardware-compiler-service`).
- [ ] **Webhook Endpoint Verification**: Test `POST /api/webhooks/razorpay` with Razorpay Test Mode webhooks (`subscription.authenticated`, `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `payment_link.paid`) and verify duplicate deliveries are ignored by `payment_events/{eventId}`.
- [ ] **RBI e-Mandate Compliance Check**: Verify all recurring plans using Razorpay Subscriptions (`pro_monthly`, `pro_annual`) are ≤₹15,000 and test the 3-day `gracePeriodUntil` behavior when a test renewal enters `pending`.
- [ ] **GST Invoice Audit**: Verify CGST (9%) + SGST (9%) vs. IGST (18%) split using the first 2 digits of a valid test GSTIN, SAC `998314` display, and 0% LUT handling on non-IN MoR exports.
- [ ] **Direct Bypass Penetration Test**: Send a direct `POST` to `hardware-compiler-service` `/api/v1/compile/esp32` without `X-Compile-Token` and with an expired token—confirm HTTP `401`/`403`.
- [ ] **Concurrent Quota Race Test**: Fire 10 simultaneous `POST /api/getUnifiedProjectInfo` or `POST /api/compiler/authorize` requests for a free-tier user at `19/20` usage—confirm exactly **1** succeeds (`200`) and **9** fail cleanly (`402 QUOTA_EXCEEDED`).
- [ ] **B2B Seat Cap & CSV Test**: Import a 51-row CSV into a `school_50` license and confirm row 51 is rejected cleanly without exceeding `seatLimit: 50`.
