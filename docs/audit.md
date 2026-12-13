# Technical audit — baseline 5.3.19
GitHub Actions run 48787050429: syntax check passed, 93 of 94 unit tests passed. The deployed-charge fixture omitted the session ID now required by paidSession; browser checks and legislation probe were skipped.
5.3.20: align the fixture with the actual Stripe response and explicitly test mismatched session IDs and modes. Preserve the strict validation. Reject oversized raw JSON before parsing; do not use untrusted forwarded-for fallback for deployed checkout rate buckets. Validate restored Stripe session live/test mode. Update browser assertions for the additional accessibility stylesheet, mobile menu and redundant verification removal. All changes need a new CI run; no real checkout or fiscal issuance authorized.

## 5.3.20 results
Run 48787435495: syntax passed, 94/94 unit tests passed. Legislative probe executed but retrieved no live texts (four unavailable). Browser journey stopped because Playwright waitForFunction used string evaluation forbidden by CSP. This is a test harness failure; do not enable unsafe-eval to make tests pass.
## 5.3.21 corrections
Use Node-side polling with page.evaluate while keeping the production CSP. Enforce Stripe mode in webhooks. Disable fiscal processing entirely when the sandbox flag is off, and never invoke fiscal operations in production; confirmation is attempted first. Fiscal documents remain suspended; historical fiscal markers may still be visible in admin. No live provider calls or actual payments authorised.

## 5.3.21 verified
Run 48787750774: 96/96 unit tests; Chromium desktop and mobile journeys passed. Legislation sources unavailable. Vercel audit preview READY; public status confirmed checkout paused, launch-check unavailable (404).
## 5.3.22
Bound PDF/OCR initialization, recognition and cleanup; discard late workers; fail rather than accept sparse native PDF text after unreliable OCR. Browser regression tests for invalid file replacements preserving the prior document. Legislation probe now distinguishes fixed HTTP/content/redirect/verification/network reasons; no raw error text. Real PDF/OCR engine and external integration testing remain outstanding. No live payments, fiscal changes or new provider activation.

## 5.3.22 verified
Run 48791318977: 99/99 unit tests, desktop/mobile browser journeys passed. Four legislation probes returned text_not_verified; no current statutory text established.
## 5.3.23 quality regression
Conservative explicit-number matching extended to findings, factual descriptions, comparison, summary and chat. Overall risk follows supported findings rather than the unverified model-level label. Added ten fictional multilingual contract fixtures with mocked API output and premium comparison checks. These are deterministic grounding/validation tests, NOT evidence of actual model accuracy or legal correctness. Exact quotes and numbers do not establish meaning, units, negation, applicability or completeness. Calculations may require human review. Live model evaluation remains pending; no billable requests authorised.

## 5.3.23 verified
Run 48796511581: 112/112 unit tests and desktop/mobile journeys passed. All four live legislative probes returned text_not_verified.
## 5.3.24 source retrieval
DR can return a JavaScript-only shell and EUR-Lex an interactive access challenge. Use a fixed published consolidated EUR-Lex link (28 May 2022), not the original 1993-only version. Add PGDL institutional database fallback for three explicitly mapped articles; require a current-version label and the requested article number/body marker, retain actual source URL and original DR URL. PGDL is supplementary, not official promulgation. No challenge bypass, historical fallback, third-party proxy, copied legal corpus or billable service. Handle legacy Portuguese charset and prevent adjacent articles being mixed. The consolidated date is not a guarantee of current applicability. Live retrieval remains subject to CI and preview verification. Foreign employment/business no longer default to the consumer directive.

## 5.3.24 verified
Run 48797052914: 115/115 unit tests, desktop/mobile browser journey passed. DR and EUR-Lex text_not_verified, PGDL network_or_timeout. No legislative text verified.
## 5.3.25
CI uses the same pinned PDF.js version as the browser and routes its installed module bytes in place of the CDN. A locally generated synthetic one-page text PDF is extracted in both Chromium viewports before the payment simulation. This tests the real text extraction engine but not CDN availability, OCR, scanned PDFs or iOS Safari. Add an opt-in read-only integration probe (`TRANSPARENT_ALLOW_READONLY_PROBE=true npm run integration:probe`) for trusted environments with existing credentials. Uses test Stripe account GET, Redis PING, OpenAI model metadata GET; no live Stripe keys, checkout creation, model generation, fiscal issuance or credential output. No automatic external probe in CI and no provider configuration changes. Requires authorized operator environment; does not establish model accuracy or actual payment delivery.

## 5.3.25 verified
Run 48797500701: 118/118 unit tests and desktop/mobile Chromium journeys passed with real text PDF extraction. Legislative sources still unavailable.
## 5.3.26 OCR regression
Pin Tesseract core 5.1.1 explicitly. CI installs exact Tesseract, WASM and Portuguese/English/Spanish trained-data packages; local test server substitutes only transport paths. Test genuine OCR in PNG, JPEG and an image-only PDF, checking amount and renewal text, blank-image rejection and preservation of the previously read contract. Block external network and paid analysis/payment calls. No fake OCR responses. Tests use synthetic, clean high-contrast images and Chromium mobile emulation, not real photographs, iPhone Safari or production CDN availability. New CI must be checked before approval.

## 5.3.26 verified
Run 48808024949: 118/118 unit tests; both browser journeys passed. Real Tesseract recognized all six synthetic PNG/JPEG/scanned PDF cases across desktop/mobile Chromium and rejected blank images while preserving earlier text. Production CDN and real device photos are not covered. Legislative access remains unverified.
## 5.3.27
Add operator-only, opt-in CLI `npm run model:probe`, guarded by TRANSPARENT_ALLOW_MODEL_PROBE=true and non-production environment. Exactly one real OpenAI request if explicitly enabled, fixed fictional Portuguese document, normal report-generation and grounding pipeline, at most 1800 completion tokens, no retries, no payment or Redis usage writes, no legislation calls, no report/credential output. The checks test selected factual coverage, not legal correctness or full model accuracy. The call may incur OpenAI charges and is not run in CI. The separately existing read-only integration probe checks Stripe test account, Redis PING and model availability. Do not copy production secrets or activate real charges; no probe was executed with live credentials here.

## 5.3.27 verified
Run 48812390541: 123/123 unit tests and desktop/mobile Chromium browser and OCR journeys passed. Production deployed at dpl_vomGn7gQiPDeAV5WtUqNho7pRyj1; paidAvailable=false. Protected preview dpl_BZSz1zWoCetVA9hxgPGHNZcbk6PH reported Stripe test mode, Redis and OpenAI model connectivity; no completed or delivered test sessions at the time checked. Real generation and paid end-to-end testing remain pending.
## 5.3.28
Reject malformed Stripe/Redis JSON and unexpected response shapes with provider-specific errors; prohibit redirects for credential-bearing requests. Retry only delivery acknowledgement (maximum three attempts, in memory, no new analysis or payment). Browser regression uses actual receipt shape and an initial simulated storage failure; no paid AI calls. Acknowledgement can still fail if the page closes or provider remains unavailable, and no document/report is persisted for recovery. No changes to prices, production approval gates, invoices, bank account or payout configuration. CI results must be verified before deployment.

## 5.3.29
Add preview-only opt-in demo link `/analisar.html?demo=1&plano=standard` (or premium). It loads the fictional test contract only after the backend confirms test mode, never replaces an existing checkout or automatically accepts consent, never initiates a payment, and ignores demo requests in production. Remove the demo parameter after use to avoid reloading it on checkout return. Extend Chromium regression for preview auto-loading and production non-loading. Production launch requirements unchanged; actual sandbox purchase and report generation still require end-to-end verification.

## 5.3.30
The authenticated, read-only admin diagnostics now show checkout configuration state and the existing commercial readiness checklist together with provider connectivity. No new mutation or activation endpoint, no changes to approval logic, no secret values and no payment creation. Added a concise launch validation sequence. CI must pass before release; configuration indicators alone are not end-to-end verification.

## 5.4.0
Unify visual styles across public pages and private report/admin views, retaining brand artwork and dark mode. Faster nonessential opening animation; truthful public payment availability in three UI languages; localized document workflow; bound PDF page acquisition, text extraction, rendering and local file reads. Premium drafts and calculations omit unsupported numeric values; exact duplicate entries removed; OpenAI redirects rejected and malformed JSON mapped to known errors. New tests for status, workflow, and report grounding. This is not a guarantee of legal accuracy or bug-free software. No production launch gates, prices, identity, bank settings or fiscal configuration changed. Browser/CI validation required before release. Actual sandbox purchase and real model output remain pending; external law retrieval remains unverified.

## 5.4.1 editorial redesign
Replace landing composition with navy editorial hero, serif headline, cream primary CTA, an explicitly illustrative report preview, and a quiet resource grid. Translate new copy into PT/EN/ES. Extend coordinated styling to pricing, analysis and reports. Retain all original assets, routes and safety gates. The 5.4.0 browser regression failed because its old opening-duration assertion measured time after screenshot capture rather than from opening; verify visibility and eventual closure instead. The full browser, OCR and unit suite must still pass before production promotion. No claims of actual legal accuracy, completed purchases or zero bugs.

## 5.4.2 free beta
Independent no-payment path, explicitly enabled by TRANSPARENT_FREE_BETA. Existing paid entitlement verification and merchant gates unchanged. Fixed campaign expires 20 Dec 2026 23:59 UTC; 20 report attempts, 80 chat attempts globally per deployment environment, 30,000 combined characters. Atomic Redis reservation before each AI request, document-bound random browser proof, 24-hour logical question entitlement, technical hash/metadata TTL 14 days. No charges or Stripe calls for beta. Reports and questions not persisted in database. User must explicitly authorise OpenAI processing and remove unnecessary personal data. Actual AI usage incurs provider charges for operator; no hard currency-budget guarantee. Existing paid sessions remain isolated. Beta availability signals configured access, not remaining capacity. Test with mocks; actual model request not claimed.
