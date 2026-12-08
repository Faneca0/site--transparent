# Transparent 3.0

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

Unit tests exercise paid-session validation, document binding, evidence verification and encrypted report storage. Manual staging checklist:
- Upload a digital PDF, a scanned PDF, JPG/PNG and TXT; verify text extraction, editing, size/page limits, recovery from errors and keyboard operation on mobile and desktop.
- Check browser console for CSP/worker errors; PDF.js and Tesseract are pinned external assets. Review versions and CSP before release.
- In Stripe test mode, pay using an official Stripe test card, return to the same tab, confirm payment and real report, print to PDF, reload to retrieve cached report.
- Cancel checkout and verify draft recovery. Try unpaid, wrong-session and changed-document requests; expect rejection. Submit two analysis requests concurrently; only one should generate an AI response. Confirm temporary failures can be retried without another payment.
- Validate multilingual output and that malicious strings in a document remain inert text. Inspect Vercel logs without including contract text.
- Validate accessibility, privacy disclosures, merchant requirements and performance; test the real live deployment before merging.

## Design and data flow

Document extraction and review occur in the browser. At checkout the server receives only SHA-256 document/proof hashes, language and jurisdiction, not contract text. A random 256-bit proof and confirmed text are temporarily in sessionStorage for the same-tab Stripe redirect. The server verifies Stripe payment, price, currency, age, proof and document hash before AI calls. A Redis NX lease coordinates duplicate requests; a conditional Lua update stores the report encrypted with AES-256-GCM using a key derived from the browser proof. Paid reports are retrievable for up to seven days from checkout creation; the encrypted cache expires seven days after generation. The exact confirmed text is now stored encrypted alongside the report for contract chat, with the same expiry. The browser proof is required for decryption. Browser text is removed after a successful response; browser proof remains until the session is cleared. OpenAI is called with store:false, which does not guarantee zero provider retention. No user email is returned by the verification API. There is no live legal research; the model must flag uncertainty and verified excerpts are checked against the submitted text. Risk labels are qualitative.

Limitations: a browser tab/session loss before report delivery may make recovery impossible without support. After delivery, users may download a private recovery key for the encrypted report and chat. Stripe payment sessions created by the original site are not accepted by v2. Redis rate limits checkout requests and prevents duplicate processing while a valid lease is held, not a full distributed abuse prevention system. OCR may miss content and model results can be wrong. The implementation is not a legal or security certification.

## Three plans
- Free: deterministic multilingual keyword screening, legibility estimate, local redaction; optional browser-provided LanguageModel AI if available (no paid cloud fallback). It is not a legal assessment. The optional model may need a local download and may not run on phones. No API charge for either path.
- Complete: 6.99 EUR, category-aware AI report and three bounded questions.
- Premium: 12.99 EUR, up to two documents combined within 100,000 characters, comparison, missing information, contradictions, negotiation draft, illustrative termination calculations and eight bounded questions.
- Both paid plans: encrypted recovery key after report delivery, calendar reminder export and official source links. These links do not constitute live legal research or verified citations. The calendar reminder requires the user's calendar app to import the file. The optional redaction masks common patterns but is not complete anonymisation.
- Chat attempts are counted server-side, even if an upstream call fails, to cap usage. The paid report itself remains recoverable until expiration. No subscription or unlimited chat.

## Cost and administration
Each paid session allows at most three attempted report generations; after that support must resolve the issue without a duplicate payment. Chat limits are three/eight attempts. Free screening does not create a checkout or call a backend. Optional /admin.html requires TRANSPARENT_ADMIN_TOKEN (random, >=32 characters) in Vercel. It reads Stripe checkout amounts for the previous 30 days, up to 1,000 sessions, and does not expose customer identities. Gross checkout amounts are not net revenue, conversion rate or profit. The admin view also displays best-effort aggregate OpenAI token usage and requests by model and operation, without document text. It does not estimate actual invoice amounts or profit. Full customer accounts, automated emails, refund handling, real-time legislative verification and accounting dashboards require additional services and are not implemented. Do not advertise them as available.

Official legal links are selected using the declared jurisdiction and contract category. Portugal includes links to consolidated legislation in Diário da República, selected articles and sector regulators. They are curated reference links, not live retrieval, not proof of current applicability, and not a substitute for the underlying legislative acts. No laws are sent to the model as verified evidence. Unknown jurisdiction receives no jurisdiction-specific links.
