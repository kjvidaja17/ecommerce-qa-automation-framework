# UI-007 CI Failure Investigation

## CI run
- Run ID: 50811497803
- Test: UI-007 - adds a product to the cart and updates its quantity
- Browsers affected: Chromium, Firefox, WebKit
- CI duration: 7m35s
- Storefront revision: `61673d282c988ac92ec9a3a2bb55b9588017e41d`

## Observed behavior
- Product is successfully added to the cart.
- Header cart button updates to show the item count.
- Playwright successfully clicks the cart button.
- The expected dialog does not appear within the 5-second assertion timeout.
- The failure reproduces across all three browser projects.

## Trace and log evidence
- Trace archive: cart diagnostics from CI run 50811497803.
- The inspected snapshots contain no dialog or identifiable cart drawer.
- No JavaScript pageError was recorded in the inspected trace events.
- HMR WebSocket handshake failures were observed.
- The Next.js storefront log explicitly reports that cross-origin access to `/_next/hmr` from `127.0.0.1` was blocked.
- The log recommends configuring `allowedDevOrigins`.
- The pinned storefront `next.config` supports the `ALLOWED_DEV_ORIGINS` environment variable.

## Important limitations
- Successful Playwright click completion does not prove the React click handler executed.
- Missing dialog snapshots establish the observed UI failure, not its root cause.
- Local Chromium passing is not conclusive because the local storefront working tree differs from the pinned CI storefront revision.
- HMR origin rejection is a confirmed configuration warning, but its causal relationship to the missing cart drawer is not established.

## Configuration change
- QA repository commit: `438dccf`
- Added `ALLOWED_DEV_ORIGINS: 127.0.0.1` to the Start Saleor Storefront workflow environment.
- No storefront application source or UI test assertion was intentionally changed as part of this configuration fix.
- CI verification of this change is pending.

## Current assessment
The cart mutation succeeds, but the cart drawer does not become visible in CI after the cart button is clicked.

The HMR origin rejection is a confirmed configuration issue and a plausible contributor to the failure.

Root cause: NOT YET ESTABLISHED.

Configuration fix status: COMMITTED, CI VERIFICATION PENDING.

## Next investigation
1. Push commit `438dccf` and trigger a fresh CI run.
2. Check whether the HMR origin rejection disappears from the storefront logs.
3. Check UI-007 results in Chromium, Firefox, and WebKit.
4. If the failure persists, continue investigating cart drawer state and client-side rendering in the pinned storefront revision.

No application or test code changes are justified by the current evidence alone.