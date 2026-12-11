# Technical audit — baseline 5.3.19
GitHub Actions run 48787050429: syntax check passed, 93 of 94 unit tests passed. The deployed-charge fixture omitted the session ID now required by paidSession; browser checks and legislation probe were skipped.
5.3.20: align the fixture with the actual Stripe response and explicitly test mismatched session IDs and modes. Preserve the strict validation. Reject oversized raw JSON before parsing; do not use untrusted forwarded-for fallback for deployed checkout rate buckets. Validate restored Stripe session live/test mode. Update browser assertions for the additional accessibility stylesheet, mobile menu and redundant verification removal. All changes need a new CI run; no real checkout or fiscal issuance authorized.

## 5.3.20 results
Run 48787435495: syntax passed, 94/94 unit tests passed. Legislative probe executed but retrieved no live texts (four unavailable). Browser journey stopped because Playwright waitForFunction used string evaluation forbidden by CSP. This is a test harness failure; do not enable unsafe-eval to make tests pass.
## 5.3.21 corrections
Use Node-side polling with page.evaluate while keeping the production CSP. Enforce Stripe mode in webhooks. Disable fiscal processing entirely when the sandbox flag is off, and never invoke fiscal operations in production; confirmation is attempted first. Fiscal documents remain suspended; historical fiscal markers may still be visible in admin. No live provider calls or actual payments authorised.
