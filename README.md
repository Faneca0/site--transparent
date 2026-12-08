# Transparent 2.0

A responsive, dependency-free-at-install-time Vercel application for paid, AI-assisted contract review. Includes PT/EN/ES interface, text editing, local PDF and image extraction, qualitative structured reports, print/PDF and Stripe Checkout.

## Deploy safely

1. Deploy branch `redesign-v2` as a Vercel preview, **not production** until verified. Node.js 20+; no framework preset or build step is required. The root HTML files and /assets must be served, and /api is Vercel Functions.
2. Keep existing `STRIPE_SECRET_KEY` and `OPENAI_API_KEY` in Vercel, not Git. For preview use Stripe test keys.
3. Create an Upstash Redis database and add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` to Vercel. Use the REST endpoint and token, not a redis:// connection string. The service fails closed before payment without these credentials.
4. Set `SITE_URL` to the canonical deployment origin (no path) in the appropriate environment; alternatively Vercel's VERCEL_URL is used. Preview checkout must return to the same accessible preview origin/tab.
5. The price is 699 EUR cents, configured on the server in lib/server.js. No old Stripe Payment Link is used; the server creates a Checkout Session. Enable payment methods appropriate for your Stripe account. No guaranteed payment method is advertised.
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

Document extraction and review occur in the browser. At checkout the server receives only SHA-256 document/proof hashes, language and jurisdiction, not contract text. A random 256-bit proof and confirmed text are temporarily in sessionStorage for the same-tab Stripe redirect. The server verifies Stripe payment, price, currency, age, proof and document hash before AI calls. A Redis NX lease coordinates duplicate requests; a conditional Lua update stores the report encrypted with AES-256-GCM using a key derived from the browser proof. Paid reports are retrievable for up to seven days from checkout creation; the encrypted cache expires seven days after generation. Raw documents are not saved to Redis. Browser text is removed after a successful response; browser proof remains until the session is cleared. OpenAI is called with store:false, which does not guarantee zero provider retention. No user email is returned by the verification API. There is no live legal research; the model must flag uncertainty and verified excerpts are checked against the submitted text. Risk labels are qualitative.

Limitations: a browser tab/session loss before report delivery may make recovery impossible without support. Stripe payment sessions created by the original site are not accepted by v2. Redis rate limits checkout requests and prevents duplicate processing while a valid lease is held, not a full distributed abuse prevention system. OCR may miss content and model results can be wrong. The implementation is not a legal or security certification.
