# UI-007 CI Failure Investigation

## Original CI failure

- Run ID: 50811497803
- Test: UI-007 - adds a product to the cart and updates its quantity
- Browsers affected: Chromium, Firefox, WebKit
- CI duration: 7m35s
- Storefront revision: `61673d282c988ac92ec9a3a2bb55b9588017e41d`

The cart drawer did not appear after the cart button was clicked. The inspected trace contained no dialog, and the storefront logs reported a blocked cross-origin Next.js HMR request from `127.0.0.1`.

The HMR origin rejection was a confirmed configuration issue. Its causal relationship to the missing drawer was not conclusively established.

## Configuration correction

- QA repository commit: `438dccf`
- Added `ALLOWED_DEV_ORIGINS: 127.0.0.1` to the Start Saleor Storefront workflow environment.
- No storefront application source was changed in the QA repository.

## Subsequent UI-007 assertion failure

CI run `50820009209` confirmed that the cart drawer was visible and the quantity increased successfully.

The remaining failure was a hardcoded price assertion:

- Expected: `$14.38`
- Actual line-item total after increasing quantity: `$23.98`

The catalog price was not stable. The cart displayed a discounted current price alongside a strikethrough original price.

## Test correction

QA repository commit: `a87340d`

The UI-007 assertion was changed to:

1. Scope the price locator to the Mighty Mug cart line item.
2. Select the current price rather than the original strikethrough price.
3. Capture the initial price dynamically.
4. Verify that the initial price is positive.
5. Increase the quantity.
6. Verify that the line-item total doubles.

This removes the dependency on a hardcoded catalog price while preserving the quantity-update behavior check.

## Verification results

- Local Chromium UI suite: 7/7 passed in 37.2 seconds.
- CI run: `50828211614`
- CI duration: 5m38s
- API tests: passed.
- TypeScript typecheck: passed.
- Chromium UI: 7/7 passed.
- Firefox UI: 7/7 passed.
- WebKit UI: 7/7 passed.
- Total cross-browser UI executions: 21/21 passed.

## Final assessment

The original cart drawer visibility failure and the subsequent stale price assertion were separate observed failures.

The latest CI run confirms that the current workflow passes API tests and all seven UI scenarios across Chromium, Firefox, and WebKit.

The HMR configuration correction is verified as part of the successful workflow. The original drawer failure's precise causal root cause remains unconfirmed.
