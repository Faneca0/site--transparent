# Transparent 3.1

A responsive, dependency-free-at-install-time Vercel application for paid, AI-assisted contract review. Includes PT/EN/ES interface, text editing, local PDF and image extraction, qualitative structured reports, print/PDF and Stripe Checkout.

## Deploy safely

1. Deploy branch `redesign-v2` as a Vercel preview, **not production** until verified. Node.js 20+; no framework preset or build step is required. The root HTML files and /assets must be served, and /api is Vercel Functions.
2. Keep existing `STRIPE_SECRET_KEY` and `OPENAI_API_KEY` in Vercel, not Git. For preview use Stripe test keys.
3. Create an Upstash Redis database and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to Vercel. Use the REST endpoint and token, not a redis:// connection string. The service fails closed before payment without these credentials.
4. Set `SITE_URL` to the canonical deployment origin (no path) in the appropriate environment; alternatively Vercel's VERCEL_URL is used. Preview checkout must return to the same accessible preview origin/tab.
5. The paid plans are 699 and 1299 EUR cents (3 and 8 chat attempts), configured on the server in lib/server.js. The free plan never calls the server or OpenAI. No old Stripe Payment Link is used; the server creates a Checkout Session. Enable payment methods appropriate for your Stripe account. No guaranteed payment method is advertised.
6. Optional `OPENAI_MODEL` (default gpt-4o-mini); must support Chat Completions structured outputs. Verify OpenAI billing, model availability, Vercel function duration (120s configured) and request limits.
7. Before production, add actual trader/controller identity, address, support contact, refund/cancellation terms, legally required consumer disclosures, tax/invoicing treatment and a complete privacy notice reviewed for the operating jurisdictions. The website currently provides functional processing information, not a legally complete policy. Define a support path for lost tabs, refunds and legacy paid customers; old payment links do not authorize v2 reports.

## Test

```sh
npm run check
npm test
```

Unit tests exercise paid-session validation, document binding, evidence verification and no report persistence. Manual staging checklist:
- Upload a digital PDF, a scanned PDF, JPG/PNG and TXT; verify text extraction, editing, size/page limits, recovery from errors and keyboard operation on mobile and desktop.
- Check browser console for CSP/worker errors; PDF.js and Tesseract are pinned external assets. Review versions and CSP before release.
- In Stripe test mode, pay using an official Stripe test card, return to the same tab, confirm payment and real report, print to PDF, reload to retrieve cached report.
- Cancel checkout and verify draft recovery. Try unpaid, wrong-session and changed-document requests; expect rejection. Submit two analysis requests concurrently; only one should generate an AI response. Confirm temporary failures can be retried without another payment.
- Validate multilingual output and that malicious strings in a document remain inert text. Inspect Vercel logs without including contract text.
- Validate accessibility, privacy disclosures, merchant requirements and performance; test the real live deployment before merging.

## Design and data flow

Document extraction happens in the browser. The confirmed text and random proof are temporarily held in same-tab sessionStorage during Stripe Checkout and removed after successful delivery. The report and original text remain only in the open page's memory for viewing and chat. No account, history or recovery key. Download the standalone HTML or save as PDF before closing or refreshing. Redis stores only a short-lived entitlement marker, attempt counters, rate-limit data and aggregate AI token metrics; no contract, report, or chat messages. Stripe retains payment records; OpenAI receives text with store:false, which does not guarantee zero provider retention. Official sources receive only fixed public URL requests, not contract text. A lost response after generation may require merchant support; never pay again automatically. Before launch, provide support contact, refund policy and legally required privacy/merchant details. Existing encrypted v2 cache keys, if any were ever deployed, must be removed by the operator (prefix tr:v2:report:) or allowed to expire; this branch does not access production Redis.

## Three plans
- Free: deterministic local keyword screening, likely category and readability, with one verbatim keyword per detected topic. No AI, legal lookup, risk rating, interpretation, export or cloud API call. The public pricing table explains plan entitlements; the accessible help dialogs describe limitations.
- Complete: 6.99 EUR, category-aware AI report and three bounded questions.
- Premium: 12.99 EUR, up to two documents combined within 100,000 characters, comparison, missing information, contradictions, negotiation draft, illustrative termination calculations and eight bounded questions.
- Both paid plans: local HTML/PDF export, calendar reminder export and selective live official legislation retrieval. Quotes must match retrieved source text. The calendar reminder requires the user's calendar app to import the file. The optional redaction masks common patterns but is not complete anonymisation.
- Chat attempts are counted server-side, even if an upstream call fails, to cap usage. The paid report is not recoverable after leaving the page. No subscription or unlimited chat.

## Cost and administration
Each paid session allows at most three attempted report generations; after that support must resolve the issue without a duplicate payment. Chat limits are three/eight attempts. Free screening does not create a checkout or call a backend. Optional /admin.html requires TRANSPARENT_ADMIN_TOKEN (random, >=32 characters) in Vercel. It reads Stripe checkout amounts for the previous 30 days, up to 1,000 sessions, and does not expose customer identities. Gross checkout amounts are not net revenue, conversion rate or profit. The admin view also displays best-effort aggregate OpenAI token usage and requests by model and operation, without document text. It does not estimate actual invoice amounts or profit. Full customer accounts, automated emails, refund handling, comprehensive legislation coverage and accounting dashboards require additional services and are not implemented. Do not advertise them as available.

At analysis time, selected public articles are fetched from the Diário da República and EUR-Lex for supported jurisdictions. Portugal has limited article coverage (general terms, distance sales, telecom, rental, employment, insurance and credit); selected EU jurisdictions receive EU directive coverage only. Retrieval is bounded, checked against expected text and fails closed if unavailable. Model legal quotations must match retrieved excerpts; no assertion of legal applicability or exhaustive coverage. Consolidated texts and the law in force at the contract date must be verified separately. No document text is sent to official sources. Real deployment must verify actual retrieval from the hosting region.

## Evidence-based preview and report
The free browser-only preview marks actual keyword matches and can select them in the text editor. Paid upgrade suggestions are conditional on detected topics and framed as questions to investigate, not existing risks. Unreadable text gets a review warning instead of an upgrade prompt. Paid factual findings, obligations, costs, deadlines, comparisons and contradictions must carry matching excerpts; unsupported items are omitted. Comparison requires excerpts from both documents. Legal references require both a retrieved legislative excerpt and a matching contract excerpt. Empty factual sections are hidden. Excerpt matching confirms textual presence, not correctness of interpretation; model summaries, questions, legal relevance and negotiation drafts still require review. The pricing matrix has accessible explanatory dialogs and covers all three plans in PT/EN/ES. No new document storage or paid requests before checkout.

## Transparent Glass
A redesigned vector mark combines an outlined document and a checkmark. The UI uses local SVG symbols, translucent surfaces and OS-driven light/dark styling via prefers-color-scheme; print stays light. Premium is recommended based on included tools, not fabricated popularity, with the existing price difference and extra questions stated. Digital Operator is a disclosed automated assistant, not a human legal consultant. Chat shows progress only while a real request is pending, without artificial delay. Default selection is Free; paid plans remain explicit choices. No extra services or storage were introduced.

## 4.0 deployment safety
Public category landing pages, web app manifest, native share, document passage reader, evidence-based premium drafts and decision summary. No service worker: avoids caching private documents; installation depends on browser/platform. Paid checkout fails closed unless PAID_LAUNCH_APPROVED=true after operator verifies required merchant identity, support and refunds, Stripe test checkout, Redis and external services. Public status exposes only availability, not secrets. Existing valid sessions remain analysable. No automatic refunds or invoicing have been activated. Confirm merchant information and legally applicable policies before paid launch.

Delivery acknowledgement: only a random receipt marker is retained before acknowledgement; a lost response may be regenerated within the existing maximum of three attempts, with the original document and proof. After rendering, the browser deletes the draft and acknowledges receipt. No reports are persisted. Admin conversion measures Stripe sessions, not visits; cost estimates use owner-configured prices for the exact model and are not invoices. If a paid response cannot be recovered, the merchant must provide support/refund. No automatic financial transfers are enabled.

## 4.1 Page-based navigation
The homepage is a compact hub; analysis, plans, how it works, sample, guides, help, privacy and terms are separate HTML pages with real URL navigation. Pricing comparison is expandable. Old home hash URLs redirect to their corresponding pages. Plan links select the requested plan without triggering checkout. The wordmark remains provisional; no final logo selected. Existing report handling and payment gates are retained. The analysis page never loads a price table or guide content.

The provisional T. loading symbol is displayed only while a page or internal navigation actually remains pending. Fast transitions are not delayed. The homepage contains about 6.7 KB of HTML, down from about 30 KB; public topic pages use one versioned stylesheet, cached by the browser. Actual network time on the live domain must be measured independently. The loading indicator cannot appear before the first HTML/CSS reaches the browser.

## 5.0 Electric glass identity
System light/dark blue themes apply across public, analysis, report and admin pages. Original decorative contract and diamond illustrations are lightweight local SVGs; no external image, video or animation API. The current mark remains provisional until the final logo is supplied. Exported reports retain a readable white print layout. Versioned CSS and SVGs are cached; documents and reports are not cached. The homepage retains separate topic routes and a Premium banner with actual plan features and price.

## 5.1 Original brand and opening
Original uploaded logo retained as a proportionate, cropped transparent PNG. The artwork is black in light mode and white in dark mode via CSS, not redrawn. Favicon/app icon uses the signature cropped from the same artwork. The first regular homepage visit in each browser tab session shows the full logo for 1500 ms while the site loads normally, dismissible with Escape; subsequent navigation retains the actual loading indicator without forced delay. No document is retained by this feature; session storage contains only a one-bit opening flag. Print and downloaded HTML reports include the original logo; exported logo is embedded locally.

## 5.1.1 Vercel Marketplace Redis
Use the existing Upstash integration's `KV_REST_API_URL` and `KV_REST_API_TOKEN` environment variables directly. No duplicate credentials are needed. A complete explicit `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` pair is also supported. Never use the read-only token, mix pairs or commit credentials. Keep `PAID_LAUNCH_APPROVED=false` pending actual sandbox tests, webhook and commercial readiness. No contracts or reports are stored in Redis.

## 5.2 Checkout branding and payment events
Register `https://transparent.bond/api/stripe-webhook` for checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed and checkout.session.expired. Configure the signing secret as a sensitive environment variable in the matching Vercel environment. The endpoint verifies the raw body HMAC, five-minute tolerance, account mode, plan and amount; it stores only a session-state marker with seven-day expiry. The actual analysis still requires the customer's local document and proof; Stripe is queried server-side before delivery. A lost browser draft cannot be recovered automatically; define support/refund policy before launch. The brand override uses the existing PNG logo URL, blue colors and system font when STRIPE_BRANDED_CHECKOUT=true; test in sandbox before enabling it. This change does not enable real charges or VAT collection. Confirm merchant details, tax treatment, consumer rights and invoicing before setting PAID_LAUNCH_APPROVED=true.

## 5.2.1 Checkout recovery and launch verification
The browser reuses the same payment proof and session ID for the same draft. The server verifies all checkout metadata before resuming; a complete session returns directly to analysis, an open session reuses Stripe Checkout, and expired sessions are explicitly identified. No new payment is created on resume. Clearing a draft requires a warning. A diagnostic GET endpoint is available only in the access-protected preview environment when the branch-specific TRANSPARENT_LAUNCH_CHECK flag is set; it verifies Redis read/write/delete with an expiring technical nonce, Stripe read access, and OpenAI model access without charging or returning private data. It is disabled in production. Sandbox transaction and commercial readiness still require verification.

## 5.2.2 Minimal document input
The analysis page accepts file uploads without displaying the extracted contract or its character count. Temporary text remains in browser memory and is used by the existing free and paid analysis flows. Manual paste/edit is removed. Optional type, jurisdiction and redaction controls are collapsed; the report language, plan and upload controls remain visible. A compact, truthful paid-unavailable message appears only when a paid plan is chosen. Second file status is independent. Reports retain supporting excerpts; no new persistent document storage or account history is introduced.

## 5.2.3 Security and privacy footer
The 15 public pages display HTTPS/TLS, Stripe Checkout (Stripe's PCI DSS Level 1 provider certification), GDPR privacy information and no contract/report history. Labels link to specific explanations and official sources. This is not a compliance certification of Transparent.bond. Before commercial launch, complete trader identity, support and privacy contact, lawful bases, data processor agreements, international-transfer safeguards, retention and consumer cancellation/refund/invoicing obligations, as applicable. Paid launch remains disabled.
