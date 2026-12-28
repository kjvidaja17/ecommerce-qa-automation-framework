# Engineering Decisions, Observations & Lessons Learned

## Purpose

This document records significant engineering decisions, environment observations, implementation challenges, troubleshooting activities, and lessons learned throughout the development of this QA automation portfolio.

It is organized chronologically and by technical topic rather than as a conversation log.

The objective is to demonstrate the engineering process behind the framework: identifying problems, investigating root causes, implementing solutions, and validating the results.

This document is maintained as the project evolves.

## Project Context

This is an independent end-to-end e-commerce QA automation portfolio built around two open-source applications:

- **Backend:** Saleor Platform
- **Storefront:** Saleor Paper / Next.js

The QA framework is built with Playwright and TypeScript.

The project aims to demonstrate reusable API automation, UI testing, GraphQL validation, database testing, cross-browser execution, continuous integration, and eventually AI-assisted QA workflows.

### Current environment baseline

| Component | Technology / Configuration |
|---|---|
| Backend | Saleor Platform 3.23 |
| Storefront | Saleor Paper / Next.js |
| API | GraphQL |
| Database | PostgreSQL 15 |
| Cache | Valkey 8.1 |
| Automation | Playwright |
| Framework language | TypeScript |
| Runtime | Node.js 24 |
| QA framework package manager | pnpm 11.29.1 |
| Storefront package manager | pnpm 10.28.1 |
| Local operating system | Windows 11 |
| Docker Engine | 29.10.1 |
| Docker Compose | 5.8.1 |
| Local UI browser | Microsoft Edge |
| CI operating system | Ubuntu GitHub-hosted runner |
| CI browser engines | Chromium, Firefox, WebKit |

The Saleor repositories are maintained separately from this QA framework.

## 1. Project Development History

### 1.1 Repository initialization and local environment

**Commits:** `1277556`, `999f148`

The project began with the creation of the QA automation repository and documentation for the local Saleor application environment.

The initial environment used Docker Compose to run the Saleor backend and its supporting services.

The main components were:

- Saleor API
- PostgreSQL
- Valkey
- Saleor Dashboard
- Supporting application services
- Saleor Paper storefront

The local application environment was established before expanding the automated test coverage.

**Engineering lesson:** Establishing a reproducible application under test is a prerequisite for meaningful API and UI automation. Tests should not depend on an application environment that has not been independently verified.

### 1.2 Reusable GraphQL API automation framework

**Commit:** `05f9061`

The initial automation framework introduced a reusable Playwright API testing structure for communicating with the Saleor GraphQL API.

The objective was to separate reusable API request functionality from individual test scenarios.

This provided a foundation for expanding API coverage without duplicating request-handling logic across tests.

**Engineering lesson:** Reusable test infrastructure makes a growing test suite easier to maintain and extend.

### 1.3 Product collection and product detail coverage

**Commits:** `fdbf13d`, `2b1d665`

API automation was expanded to cover product collection retrieval and individual product details.

This established positive API scenarios around the main product data used by an e-commerce storefront.

### 1.4 Negative GraphQL validation scenarios

**Commits:** `0516874`, `1eae334`, `7abf914`, `e55fdf3`

The API suite was expanded beyond successful requests.

Scenarios included:

- Unknown GraphQL fields.
- Requests for nonexistent products.
- Missing GraphQL variables.
- Null GraphQL variables.

These tests help validate how the API handles malformed or invalid requests instead of testing only successful application behavior.

**Engineering lesson:** Negative testing is important for verifying error handling, input validation, and API contract behavior.

### 1.5 Pagination and cursor validation

**Commits:** `3a436c8`, `d723293`

Pagination testing was expanded to cover malformed cursors and boundary behavior.

The malformed cursor scenarios increased the suite to 22 passing tests at that milestone. Further pagination boundary coverage brought the suite to 25 passing tests.

Additional scenarios covered cursor-based pagination behavior and boundary conditions.

**Engineering lesson:** Testing pagination requires more than confirming that a first page can be retrieved. Cursor validity, page boundaries, ordering, and forward/backward navigation also need attention.

### 1.6 Initial storefront UI automation

**Commit:** `960c75e`

The first three unique UI test cases were added:

| ID | Test Scenario |
|---|---|
| UI-001 | Storefront homepage loading |
| UI-002 | Featured products displayed on the homepage |
| UI-003 | Navigation from a featured product to its product details |

The UI suite uses Playwright's browser automation capabilities to validate user-facing behavior.

### 1.7 Browser project expansion

**Commits:** `c6620ae`, `30885bf`

The Playwright configuration was expanded to define separate UI browser projects:

- `ui`: Microsoft Edge through Playwright's installed Edge channel.
- `ui-chromium`: Playwright-managed Chromium.
- `ui-firefox`: Playwright-managed Firefox.
- `ui-webkit`: Playwright-managed WebKit.

The same three unique UI scenarios can execute across all four projects.

This provides 12 possible UI test executions when all four browser projects are selected.

The CI workflow currently executes the three managed browser engines, resulting in nine UI executions. The Edge project remains available for local Windows testing.

**Engineering lesson:** Browser configuration and browser execution are separate concerns. A project can be configured even when its browser binary is unavailable in a particular environment.

### 1.8 Expanded storefront UI and cart workflow

The UI suite was expanded from three to seven unique scenarios.

The additional coverage validates:

- Product links in the featured collection.
- Product links on the catalog listing page.
- Multiple product detail pages.
- Adding a product to the cart and increasing its quantity.

These scenarios extend coverage beyond initial storefront navigation into catalog discovery and a meaningful shopping interaction.

The local Microsoft Edge suite passed all seven UI tests. The updated scenarios have not yet been verified by the GitHub Actions cross-browser workflow.

**Engineering lesson:**

UI coverage should target meaningful user journeys and distinct application risks rather than increase test counts without a clear purpose.

## 2. Environment and Compatibility Observations

### 2.1 Windows Smart App Control and Playwright-managed Chromium

**Observation**

Windows Smart App Control blocked Playwright-managed Chromium executables on the local development machine.

Code Integrity events identified executable and library blocking involving Playwright's Chromium installation.

This prevented reliable local execution using the managed Chromium browser.

**Resolution**

Microsoft Edge was configured as the local UI browser through Playwright's `msedge` channel.

The Windows security feature was left enabled.

GitHub Actions uses a Linux runner, where Playwright-managed Chromium, Firefox, and WebKit were successfully installed and executed.

**Outcome**

- Microsoft Edge works for local Windows UI testing.
- Chromium, Firefox, and WebKit work in Linux CI.
- Disabling Windows security protections is not required.

**Lesson**

A testing environment should adapt to legitimate operating-system security constraints rather than weakening security controls unnecessarily.

### 2.2 PostgreSQL port conflict

**Observation**

The local Windows environment already had a PostgreSQL installation using the default host port.

Running Saleor's PostgreSQL container on the same host port would create a conflict.

**Resolution**

A local-only `docker-compose.override.yml` was used to expose the container database through:

`127.0.0.1:5433:5432`

The PostgreSQL container continues to listen on port 5432 internally.

**Outcome**

The Saleor database can run alongside the existing local PostgreSQL installation.

The local override is not part of the QA framework repository and is not required by the GitHub Actions environment.

**Lesson**

Local machine-specific configuration should be separated from the reproducible application and CI configuration.

### 2.3 Separate Saleor repositories

**Observation**

Saleor Platform and Saleor Paper are independent repositories with their own dependency configurations and development workflows.

Their local working trees can also contain changes that are not part of their upstream commits.

**Resolution**

The CI workflow checks out specific upstream revisions:

| Repository | Pinned Revision |
|---|---|
| Saleor Platform | `ab6315bd59c58b4815175df4c679107ff9695be4` |
| Saleor Storefront | `61673d282c988ac92ec9a3a2bb55b9588017e41d` |

CI does not depend on uncommitted changes in the local Saleor repositories.

**Lesson**

Pinning application-under-test revisions makes CI more reproducible and avoids accidental dependencies on local working-tree modifications.

## 3. Dependency and Package Manager Decisions

### 3.1 Different pnpm versions

**Observation**

The Storefront and QA framework declare different package manager versions:

| Project | pnpm Version |
|---|---|
| Saleor Storefront | 10.28.1 |
| QA automation framework | 11.29.1 |

The first CI implementation attempted to initialize the Storefront package manager through `pnpm/action-setup`.

The action resolved the root QA framework `package.json`, which declared pnpm 11.29.1, and detected a conflict with the explicitly requested Storefront version 10.28.1.

**Resolution**

The Storefront dependencies are installed with an explicit package manager invocation:

`npx --yes pnpm@10.28.1 install --frozen-lockfile`

The QA framework continues using `pnpm/action-setup` with pnpm 11.29.1.

**Outcome**

Both repositories install dependencies using their own declared package manager versions.

**Lesson**

A monorepo-style CI workspace containing independent repositories must resolve package manager versions from the correct project, not assume a single package manager version applies to everything.

### 3.2 Storefront package build allowlist

**Observation**

The local Storefront `pnpm-workspace.yaml` contained additional dependency build configuration.

The pinned upstream revision already included `minimumReleaseAgeExclude`, but did not contain the local `onlyBuiltDependencies` configuration.

The first CI implementation incorrectly treated the existing release-age setting as a conflict and stopped execution.

**Resolution**

The CI workflow verifies that the expected upstream release-age exclusion setting exists and adds the missing `onlyBuiltDependencies` allowlist only when it is absent.

The allowlist includes:

- `@parcel/watcher`
- `@swc/core`
- `esbuild`
- `unrs-resolver`

**Outcome**

The Storefront dependency installation passed in GitHub Actions.

**Lesson**

Before modifying a pinned dependency configuration, compare the local configuration with the actual pinned upstream revision. Do not assume every local change is absent upstream.

### 3.3 Storefront startup and pnpm availability

**Observation**

The Storefront dependency installation succeeded, but its startup step initially failed:

`nohup: failed to run command 'pnpm': No such file or directory`

Using `npx` to install dependencies did not automatically make pnpm available in the later CI step.

The Storefront's `predev` lifecycle also invokes pnpm for code generation.

**Resolution**

The startup command was changed to:

`nohup npx --yes --package=pnpm@10.28.1 pnpm dev`

This exposes the correct pnpm executable to the Storefront startup process and its child scripts.

**Outcome**

Storefront startup and readiness checks subsequently passed.

**Lesson**

A tool available to one CI step is not necessarily available to another. Background processes and lifecycle scripts must also receive the required runtime dependencies and PATH configuration.

## 4. API and UI Test Design Observations

### 4.1 Stable Saleor test data

The API test suite depends on Saleor's seeded test data.

The CI workflow uses the same Saleor database initialization process as the local application:

1. Start PostgreSQL and supporting services.
2. Apply database migrations.
3. Run Saleor's `populatedb` command.
4. Start the Saleor API.
5. Verify GraphQL API readiness before tests execute.

The seeded product catalog provides the application data used by product retrieval, pagination, and storefront UI scenarios.

**Lesson**

Automated tests that depend on application fixtures should use a controlled and reproducible data initialization strategy.

### 4.2 Promotional pricing and a brittle UI assertion

**Observation**

UI-003 initially asserted that the Monospace Tee product detail page displayed exactly `$20.00`.

GitHub Actions executed the test in Chromium, Firefox, and WebKit. All three executions failed on the same price assertion.

The captured browser DOM showed:

- Product: Monospace Tee.
- Current displayed price: `$12.00`.
- Size variants marked as 40% off.

The seeded Saleor data included promotional pricing. The actual displayed price was therefore different from the hardcoded test expectation.

**Root Cause**

The test assumed a fixed product price even though the seeded product data included a promotion.

The failure was consistent across all three browser engines, indicating a shared test-data expectation problem rather than an independent browser compatibility defect.

**Resolution**

The exact `$20.00` locator was replaced with a currency-format assertion:

`page.locator('main').getByText(/^\$\d+\.\d{2}(?:\s*-\s*\$\d+\.\d{2})?$/).first()`

The test still verifies that a formatted price is visible without assuming a specific promotional price.

**Outcome**

- The corrected UI-003 passed locally in Microsoft Edge.
- UI-003 subsequently passed in Chromium, Firefox, and WebKit in CI.
- The complete cross-browser UI suite passed.

**Lesson**

UI tests should validate the intended behavior without making unnecessary assumptions about mutable test data.

A navigation test should confirm that a valid product detail page loads and displays a price. Exact promotional-price calculations should be tested separately with dedicated API/UI assertions.

### 4.3 Browser execution and operating-system scope

The project currently has four UI browser projects:

| Browser Project | Current Execution |
|---|---|
| Microsoft Edge | Local Windows |
| Chromium | GitHub Actions on Ubuntu |
| Firefox | GitHub Actions on Ubuntu |
| WebKit | GitHub Actions on Ubuntu |

The GitHub Actions workflow uses `pnpm test:ui:engines`, which selects Chromium, Firefox, and WebKit.

WebKit on Linux provides browser-engine coverage. It does not establish compatibility with the branded Safari browser running on macOS.

**Lesson**

Browser-engine coverage and operating-system/browser-product compatibility are different validation dimensions.

### 4.4 UI worker configuration and local stability

The local Edge UI test command explicitly sets one worker:

`pnpm test:ui` runs `playwright test --project=ui --workers=1`.

This setting was introduced after the local UI suite experienced prolonged execution with its default worker configuration. With one worker, all three UI tests completed successfully in approximately 13 seconds.

This is a practical stability configuration. The earlier stalls were not conclusively attributed to a specific root cause.

The Playwright configuration also sets `workers: 1` whenever the `CI` environment variable is enabled. This applies to both API and UI test execution in GitHub Actions.

The additional local Chromium, Firefox, and WebKit scripts do not explicitly set a worker count.

**Lesson**

Worker configuration should be documented at the command and environment level. A local script override and a CI-wide configuration are separate mechanisms.
### 4.5 Cart addition and quantity update

**Scenario**

UI-007 exercises a core cart interaction using the Mighty Mug product.

The test:

1. Opens the product detail page.
2. Adds the product to the cart.
3. Opens the cart drawer.
4. Verifies the initial item count.
5. Increases the quantity.
6. Verifies the updated item count and subtotal.

The test validates a meaningful state change rather than only checking that the cart interface is visible.

**Outcome**

UI-007 passed locally in Chromium as part of the seven-test UI suite (7/7 in 37.2 seconds).

The initial hardcoded price assertion was replaced with a price-independent quantity check. The test scopes the locator to the Mighty Mug cart item, selects the current discounted price, and verifies that the line-item total doubles when quantity increases.

CI run `50828211614` subsequently passed API tests, TypeScript typecheck, and all seven UI scenarios in Chromium, Firefox, and WebKit (21/21 UI executions). The complete workflow finished in 5m38s.

**Lesson**

Interactive UI tests should account for asynchronous state updates and scope locators to the relevant component when the same displayed value appears in multiple locations.

### 4.6 Cart quantity decrease and item removal

**Scenarios**

Two additional UI scenarios extend cart lifecycle coverage:

- **UI-008:** Adds a product, increases its quantity, then decreases it. Verifies that the cart returns to one item and the original line price is restored.
- **UI-009:** Adds a product, opens the cart drawer, removes the product, and verifies that the empty-cart message is displayed.

**Implementation notes**

- Both scenarios use the Mighty Mug product.
- Assertions verify the resulting cart state rather than relying on fixed product prices.
- The removal locator uses the product-specific accessible button name exposed by the cart drawer.

**Outcome**

Both scenarios passed individually in local Chromium.

The complete cart workflow regression (UI-007 through UI-009) passed: **3/3 tests in 31.5 seconds**.

The complete storefront UI suite also passed: **9/9 tests in 55.0 seconds**.

TypeScript validation passed with `pnpm run typecheck`.

These results establish local Chromium validation. The expanded nine-test suite passed GitHub Actions CI run `51518830361`, including Chromium, Firefox, and WebKit.

**Engineering lesson**

Cart testing should validate the complete item lifecycle, including quantity changes, price recalculation, removal, and the resulting empty state. Dynamic price assertions make tests resilient to valid catalog pricing and promotions.

### 4.7 Guest checkout email validation

**Scenarios**

Two UI scenarios extend checkout contact-step validation coverage:

- **UI-010:** Attempts to continue guest checkout without entering an email address and verifies that the email field is marked invalid and its validation message is displayed.
- **UI-011:** Enters an invalid email address and verifies the same validation feedback.

**Implementation notes**

- Both scenarios add the Mighty Mug product, open the cart drawer, and navigate through its checkout link.
- The tests verify the email input's `aria-invalid` attribute and the associated `#email-error` alert.
- The cart dialog is explicitly awaited before following the checkout link to ensure deterministic navigation.
- These scenarios cover contact-step validation, not the complete shipping, payment, or order-completion workflow.

**Outcome**

Both scenarios passed locally. The complete storefront UI suite passed: **11/11 tests** in Chromium. TypeScript validation also passed with `pnpm run typecheck`.

The expanded eleven-test suite passed GitHub Actions CI run `51522590186`, including Chromium, Firefox, and WebKit.

**Engineering lesson**

Checkout validation should be tested at the user-facing form boundary. Checking accessible validation state and its associated alert verifies both input feedback and the presence of an announced error without coupling the tests to translated message text.

### 4.8 Product variant selection

**Scenario**

- **UI-012:** Selects the Medium size on the Monospace Tee product page and verifies the selected state and URL updates.

**Implementation notes**

- Uses the actual seeded product at `/en/default-channel/products/ascii-tee`.
- Locates the size option by a partial accessible-name match (`Size M`), accommodating the discount text included in the full accessible name (`Size M, 50% off`).
- Verifies `aria-pressed="true"` after selection.
- Verifies that the URL contains both the `size` attribute and the selected `variant` identifier.

**Validation**

- UI-012 passed locally in Chromium.
- `pnpm run typecheck` passed.
- GitHub Actions CI run `51541793124` passed all 13 UI scenarios in Chromium, Firefox, and WebKit.

## 5. CI Implementation and Troubleshooting History

### 5.1 CI workflow design

The GitHub Actions workflow is:

`.github/workflows/saleor-qa.yml`

It triggers on:

- Pushes to `main`.
- Pull requests targeting `main`.
- Manual workflow dispatch.

The workflow uses an Ubuntu GitHub-hosted runner.

The main sequence is:

1. Check out the QA framework.
2. Check out pinned Saleor Platform and Storefront revisions.
3. Install Node.js.
4. Install Storefront dependencies using pnpm 10.28.1.
5. Start PostgreSQL, Valkey, and Jaeger.
6. Wait for database and cache readiness.
7. Apply Saleor database migrations.
8. Populate the Saleor test database.
9. Start the Saleor API.
10. Verify GraphQL API readiness.
11. Start the Saleor storefront.
12. Install QA framework dependencies using pnpm 11.29.1.
13. Install Playwright browsers and required system dependencies.
14. Run TypeScript validation.
15. Run API tests.
16. Run Chromium, Firefox, and WebKit UI tests.
17. Upload Playwright reports.
18. Stop Saleor services and remove the temporary database volumes.

Playwright HTML reports and test result artifacts are uploaded even when the test run fails. The artifact retention period is 14 days.

### 5.2 Workflow validation with actionlint

The workflow was validated using the official `actionlint` Docker image.

The initial validation identified ShellCheck warnings (`SC2034`) because Bash retry-loop variables were declared but not referenced.

**Resolution**

The retry loops were converted to Bash arithmetic loops, referencing the counter in the loop condition and increment.

The resulting workflow passed actionlint validation.

**Lesson**

A valid YAML file is not necessarily a valid or maintainable GitHub Actions workflow. Workflow linting and embedded shell-script validation should be performed before committing.

### 5.3 CI failure and correction history

The following table records the actual CI troubleshooting progression.

| CI Run / Commit | Problem | Resolution |
|---|---|---|
| `49804798127` / `7e8d301` | Storefront workspace configuration guard rejected an existing upstream setting | Corrected the guard to preserve existing release-age exclusions and add only missing build dependencies |
| `49805542026` / `b3bfe7f` | pnpm Action detected conflicting package manager versions | Removed the conflicting Storefront setup action and used an explicit pnpm 10.28.1 invocation |
| `49806103457` / `cdcbb1b` | Storefront startup could not locate pnpm | Used npx to expose pnpm to the startup process and its lifecycle scripts |
| `49807499371` / `dbee41d` | UI-003 expected a fixed `$20.00` price, while Saleor rendered `$12.00` due to a promotion | Changed the assertion to verify formatted currency rather than a fixed amount |
| `49810079926` / `3f3d8f3` | All environment and test stages completed successfully | First fully successful CI run |
| `50811497803` / `438dccf` | UI-007 cart drawer did not appear across Chromium, Firefox, and WebKit. Storefront logs exposed a blocked cross-origin Next.js HMR request from `127.0.0.1` | Added `ALLOWED_DEV_ORIGINS: 127.0.0.1` to the CI storefront startup environment. The configuration was included in successful CI run `50828211614`; the original drawer failure causal root cause remains unconfirmed. |
| `50820009209` / `a87340d` | UI-007 used a hardcoded cart price that no longer matched the discounted catalog price | Replaced the fixed price with a dynamically captured current price and verified that the line-item total doubles when quantity increases. Verified successfully in CI run `50828211614` across all three browser engines. |

### 5.4 First successful CI milestone

**Date:** December 16, 2026

**Successful GitHub Actions run:** [49810079926](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/49810079926)

The first fully successful pipeline completed:

| Validation | Result |
|---|---|
| Saleor environment initialization | Passed |
| PostgreSQL migrations | Passed |
| Saleor test data seeding | Passed |
| GraphQL API readiness | Passed |
| Storefront startup | Passed |
| Playwright browser installation | Passed |
| TypeScript validation | Passed |
| API regression tests | 41 passed |
| Chromium UI tests | 3 passed |
| Firefox UI tests | 3 passed |
| WebKit UI tests | 3 passed |

**Total:** 50 successful test executions.

There are 44 unique test cases: 41 API tests and 3 UI scenarios. The three UI scenarios each execute in three CI browser engines, producing nine UI executions.

The Microsoft Edge UI project is additionally available for local Windows testing and is not part of the 50-execution GitHub Actions run.

**Achievement**

The pipeline now demonstrates an integrated, reproducible e-commerce QA environment that initializes the application, validates its API, starts the storefront, and runs cross-browser UI regression tests.

### 5.5 Latest successful regression verification

**Commit:** `067a1d5`

**CI run:** [49821016915](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/49821016915)

Following the first successful pipeline, UI-003 was updated to support both a single displayed product price and a price range. The earlier assertion accepted only a single currency amount.

The `pnpm test:ui` script was also configured to use one worker for more predictable local execution.

The updated commit completed the GitHub Actions workflow successfully.

| Validation | Result |
|---|---:|
| API test executions | 41 passed |
| Chromium UI executions | 3 passed |
| Firefox UI executions | 3 passed |
| WebKit UI executions | 3 passed |
| Total test executions | **50 passed** |
| TypeScript typecheck | Passed |

At the time of this historical correction, the portfolio contained 44 unique test cases: 41 API tests and 3 UI scenarios. The subsequent expansion to seven UI scenarios is documented in Section 5.6.

**Achievement**

The latest changes were verified by the complete CI regression pipeline, preserving the existing API coverage and cross-browser UI coverage while making the product-price assertion more tolerant of valid storefront price presentation.
### 5.6 Expanded local regression milestone

The local regression suite has since expanded beyond the coverage recorded in CI run `49821016915`.

| Validation | Current local result |
|---|---:|
| API test cases | 41 |
| UI test cases | 7 |
| Unique test cases | 48 |
| Microsoft Edge UI executions | 7 passed |
| Chromium UI executions | 7 passed |
| Firefox UI executions | 7 passed |
| WebKit UI executions | 7 passed |
| Total cross-browser UI executions | **21 passed** |
| TypeScript typecheck | Passed |

The local Windows cross-browser regression now verifies all seven UI scenarios across Chromium, Firefox, and WebKit: 21/21 executions passed. Microsoft Edge also retains its separate 7/7 local verification.

The diagnostic CI run verified 41 API tests and seven UI scenarios across three browser engines: 62 executions and 48 unique test cases.

### 5.4 CI Migration Performance Investigation

**Investigation commit:** `a2a7de2`
**Diagnostic CI run:** `50832827288`
**Result:** Successful

The CI workflow was instrumented to measure Django database migration execution separately from Docker Compose container startup.

Verified results:

| Measurement | Result |
|---|---:|
| Previous successful CI baseline | 5m38s |
| Diagnostic CI run | 5m39s |
| Previous migration step duration | 2m25s |
| Django migration execution | 125 seconds |
| API tests | Passed |
| Chromium UI tests | Passed |
| Firefox UI tests | Passed |
| WebKit UI tests | Passed |

**Engineering findings:**

- Django migration execution accounts for most of the time spent in the migration step.
- The diagnostic confirms that migration execution itself takes approximately 125 seconds in the observed CI environment.
- Total CI runtime remained effectively unchanged compared with the previous successful baseline.
- The diagnostic instrumentation is not a performance optimization.
- No migrations were skipped, removed, or modified.
- Existing API and three-engine browser coverage was preserved.

#### Per-Migration Timing Instrumentation

A follow-up diagnostic has been prepared to identify which individual Django migrations contribute most to the database initialization time.

**Instrumentation approach:**

- Wrap Django's `MigrationExecutor.apply_migration()` method to record individual migration execution durations.
- Include the Django app label, migration name, and elapsed time in CI logs.
- Initialize Django before importing the migration executor.
- Continue invoking the standard `migrate --noinput` management command.
- Preserve migration execution and failure propagation.

**Validation status:** Implementation is prepared locally but has not yet been committed or verified in GitHub Actions.

**Expected outcome:** Identify the most time-consuming migrations and establish whether targeted performance improvements are possible without skipping migrations or compromising reproducible database initialization.

Individual migration timings and optimization results must only be documented after successful CI validation.

**Next action:** Commit and validate the per-migration timing instrumentation in GitHub Actions. Analyze the measured migration durations, then evaluate targeted optimizations against the 5m38s successful baseline without compromising reproducible database initialization or test coverage.

## 6. Current Technical Decisions

The following decisions currently guide the project:

| Area | Decision | Reason |
|---|---|---|
| Application under test | Saleor Platform and Paper | Realistic open-source e-commerce application |
| API automation | Playwright API testing | Shared test framework and API/UI integration |
| UI automation | Playwright with TypeScript | Reusable browser automation |
| Local Windows browser | Microsoft Edge | Playwright-managed Chromium is blocked by local security controls |
| CI browser engines | Chromium, Firefox, WebKit | Cross-browser coverage on Linux |
| Database initialization | Saleor migrations and `populatedb` | Reproducible test fixtures |
| Application revisions | Pin upstream Git commit SHAs | Reduce CI drift |
| Package managers | Preserve each repository's declared version | Avoid dependency compatibility conflicts |
| Local database port | PostgreSQL exposed through port 5433 | Avoid conflict with host PostgreSQL |
| CI database port | PostgreSQL container port 5432 | Use the normal Compose configuration |
| CI validation | actionlint, TypeScript, API and UI tests | Validate workflow, code and application behavior |

## 7. Known Limitations

The following capabilities are not yet implemented or fully validated:

- Automated PostgreSQL database testing and data validation.
- Dedicated Windows GitHub Actions execution.
- Native macOS Safari compatibility testing.
- Product variant and attribute coverage beyond current scenarios.
- Product variant and attribute coverage beyond current scenarios.
- Checkout workflow automation.
- Expanded customer and order API coverage.
- Python utilities and supporting test scripts.
- Integrated API, UI, and database end-to-end validation.
- AI-assisted test design, failure analysis, and QA workflow automation.

The existing CI pipeline executes on Ubuntu only. It should not be described as cross-operating-system testing.

## 8. Future Engineering Improvements

Planned improvements include:

1. Extend UI coverage with product variant validation and checkout scenarios where they address distinct risks.
2. Add database assertions and PostgreSQL test automation.
3. Introduce Python utilities where they provide measurable value.
4. Add integrated API, UI, and database validation workflows.
5. Add Windows CI coverage for Edge and evaluate additional Windows browser execution.
6. Add macOS CI for actual Safari compatibility validation.
7. Explore AI-assisted test generation, test data analysis, failure classification, and automated QA workflows.
8. Improve CI performance through dependency and browser caching where appropriate.
9. Expand test reports and test-result traceability.

## 9. Documentation and Maintenance Policy

This document should be updated when a milestone introduces:

- A meaningful technical decision.
- A significant environment or compatibility observation.
- A reproducible defect and confirmed root cause.
- A non-obvious implementation workaround.
- A change in test coverage or CI architecture.
- A newly verified limitation or capability.

Only verified findings should be presented as resolved.

Failed experiments may be documented when they provide a useful engineering lesson, but should be clearly distinguished from the final implementation.

The goal is to keep this document useful for technical reviewers, future contributors, and project maintenance, not to reproduce every development conversation.

### 9.1 Playwright Browser Caching (December 23, 2026)

**Decision:** Cache Playwright browser binaries in GitHub Actions using `actions/cache@v5`.

**Implementation:**
- Cache path: `~/.cache/ms-playwright`
- Cache key: operating system and `pnpm-lock.yaml` hash.
- Retain installation of Chromium, Firefox, and WebKit.
- Retain `playwright install --with-deps` to preserve system dependency setup.

**Verification:**

| CI run | Cache result | Workflow duration |
|---|---|---:|
| 50828211614 | No browser cache | 5m38s |
| 51271905320 | Cache populated | 5m25s |
| 51273079087 | Cache restored successfully | 4m56s |

The confirmed cache-hit run completed 42 seconds faster than the original baseline (approximately 12.4%).

All API tests and Chromium, Firefox, and WebKit UI tests passed.

**Conclusion:** Browser caching is retained as a validated CI optimization. The measured improvement is an overall workflow comparison, not an isolated measurement of browser installation time.


### 9.2 PostgreSQL synchronous_commit Experiment (December 23, 2026)

**Objective:** Determine whether disabling synchronous commit for the disposable CI migration process reduces Saleor migration execution time.

**Experiment:**
- Set `PGOPTIONS="-c synchronous_commit=off"` only in the migration container shell.
- Did not modify Saleor migration files or database-wide configuration.
- Retained all migrations and regression tests.

**Results:**
| Measurement | Duration |
|---|---:|
| Previous migration baseline | 152 seconds |
| Experiment run (51276042067) | 167 seconds |
| Difference | +15 seconds |

**Decision:** Revert the experiment. The measured migration duration increased by 15 seconds, providing no performance benefit.

**Revert:**
- Experiment commit: `beae469`
- Revert commit: `5003fc4`
- Post-revert CI run: `51277428370`
- Post-revert CI result: Success (6m14s)
- API and Chromium, Firefox, and WebKit regression tests passed.

**Conclusion:** Retain PostgreSQL's default synchronous commit behavior. Do not pursue this optimization again without new supporting evidence.


### 9.3 Saleor Seed Data Optimization (December 24, 2026)

**Objective:** Reduce CI test-data initialization time without affecting the application data required by the current regression suite.

**Experiment:**
- Updated the Saleor `populatedb` command to include `--withoutimages`.
- Preserved superuser creation and the remaining Saleor seed-data operations.
- Did not modify Saleor source code or migration files.
- Kept the existing API and Chromium, Firefox, and WebKit regression tests unchanged.

**Implementation:**

`manage.py populatedb --createsuperuser --withoutimages`

**Results:**

| CI run | Seed duration | Result |
|---|---:|---|
| 51277428370 (previous baseline) | 30 seconds | Success |
| 51281755143 (experiment) | 23 seconds | Success |
| 51501803382 (repeat experiment) | 25 seconds | Success |

The two experimental runs averaged 24 seconds, approximately 20% below the observed 30-second baseline.

Both experimental runs passed TypeScript validation, API regression tests, and Chromium, Firefox, and WebKit UI tests.

**Decision:** Retain `--withoutimages` in the CI seed command.

**Limitations:**
- The timing comparison is observational, not a controlled benchmark.
- The current regression suite passes without generated product images.
- Future image-dependent tests must explicitly reassess this decision.

**Conclusion:** Omitting generated images is a validated configuration for the current CI regression suite and provides a modest observed reduction in seed initialization time.

### 9.4 Playwright Failure Diagnostics (December 24, 2026)

**Objective:** Improve the evidence available when automated tests fail without introducing unnecessary video recording or changing CI artifact retention.

**Implementation:**
- Retain Playwright execution traces on failure using `trace: 'retain-on-failure'`.
- Capture screenshots only when tests fail using `screenshot: 'only-on-failure'`.
- Keep the existing `list` and HTML reporters.
- Keep `test-results` as the Playwright output directory.
- Preserve the existing GitHub Actions artifact upload of `playwright-report/` and `test-results/`, with 14-day retention.

**Validation:**
- TypeScript validation: passed.
- Local Chromium UI regression: 7/7 passed in 37 seconds.
- A controlled, deliberately failing Edge test generated `test-failed-1.png` (96,345 bytes) and `trace.zip` (563,809 bytes).
- Screenshot and trace artifact generation was verified under the local `ui` project.

**Decision:** Retain screenshot capture on failure alongside the existing trace configuration. Do not enable video recording or change CI artifact retention at this stage.

**Conclusion:** The framework now has configured screenshot and trace diagnostics for test failures while preserving its existing reporting and CI artifact workflow.

### 4.9 Selected product variant added to cart

**Objective:** Extend storefront regression coverage beyond variant selection and URL updates to include the add-to-cart workflow.

**Test scenario:**
- Open the Monospace Tee product page.
- Select Size M.
- Verify the selected option and variant URL.
- Add the product to the cart.
- Open the cart and verify the Monospace Tee cart item is visible.

**Validation:**
- Local Chromium UI-013: 1/1 passed.
- GitHub Actions CI run `51541793124`: UI-013 passed in Chromium, Firefox, and WebKit.
- TypeScript typecheck: passed.
- Cross-browser CI validation: passed in all three browser engines.

**Decision:** Retain this scenario as a separate UI regression test. It covers the selected-variant add-to-cart journey, complementing UI-012's variant selection and URL assertions.

**Limitation:** The current assertion confirms the product is present in the cart; it does not independently verify the displayed variant attribute in the cart.

### 4.10 Discounted variant accessible-name matching

**Issue:** UI-012 and UI-013 initially failed in all three CI browser engines because the exact accessible-name locator `Size M` did not match the discounted option.

**Evidence:** The Playwright accessibility snapshot showed the button's accessible name as `Size M, 50% off`.

**Resolution:** Removed `exact: true` from both size locators, allowing Playwright to match the stable `Size M` portion while retaining the accessible role-based locator.

**Validation:**
- UI-012 and UI-013: 2/2 passed locally in Chromium.
- TypeScript typecheck: passed.
- GitHub Actions CI run `51541793124`: 41/41 API tests and 39/39 UI executions passed across Chromium, Firefox, and WebKit (80/80 total).

### 4.11 API/UI product variant integration test

**Objective:** Verify that a product variant returned by the Saleor GraphQL API corresponds to the variant selected by a user in the storefront.

**Implementation:**

- Added `tests/integration/product-variant.spec.ts`.
- Reused the existing typed `executeGraphQL` helper to retrieve product variant IDs and names from Saleor.
- Queried the `ascii-tee` product in `default-channel`.
- Selected Size M in the storefront.
- Verified the selected option and variant URL.
- Compared the storefront's selected variant ID with the ID returned by the API.
- Disposed of the dedicated API request context after execution.

**Execution architecture:**

- Added a dedicated Playwright `integration` project using Chromium.
- Added an integration CI step after API tests and before the cross-browser UI suite.
- The integration scenario executes once; it is not multiplied across the three UI browser engines.

**Validation:**

- Local integration test: 1/1 passed.
- TypeScript typecheck: passed.
- GitHub Actions run [51549490394](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/51549490394): successful.
- API regression: 41 tests passed.
- API/UI integration: 1 test passed.
- Cross-browser UI regression: 39 executions passed across Chromium, Firefox, and WebKit.
- Total: 81 successful test executions covering 55 unique scenarios.
- Workflow duration: 7m44s.

**Decision:** Retain API/UI integration as a separate test category. It validates consistency between backend product data and storefront selection without coupling API and UI retrieval into a single test fixture or repeating the scenario across every UI browser.

**Limitation:** This is product-variant integration coverage, not database integration coverage. Direct PostgreSQL validation and broader API/UI/database workflows remain future work.

### 4.12 GraphQL response extensions support

**Objective:** Improve the GraphQL client's response typing so it represents optional metadata returned by the Saleor GraphQL API.

**Implementation:**

- Extended `GraphQLResponse<TData>` in `src/api/graphql-client.ts`.
- Added the optional `extensions?: Record<string, unknown>` property.
- Preserved the existing request execution, response parsing, and error-handling behavior.
- No changes to existing API or integration test scenarios.

**Validation:**

- TypeScript typecheck: passed.
- API and integration tests: 42/42 passed locally.
- GitHub Actions run [51597537932](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/51597537932): successful.
- `git diff --check`: passed after removing an extra trailing blank line.

**Decision:** Retain the optional extensions property to support GraphQL response metadata without introducing unnecessary client abstractions.

**Limitation:** The extensions field is intentionally typed as a generic record. Specific metadata structures, such as query cost, can receive dedicated types if future test scenarios require them.

### 4.13 Shared Playwright UI project configuration

**Objective:** Reduce duplicated configuration across browser-specific UI projects.

**Implementation:**

- Introduced a shared `uiProjectOptions` configuration object.
- Centralized the UI test match pattern and storefront base URL.
- Reused shared settings across Edge, Chromium, Firefox, and WebKit projects.
- Preserved browser-specific settings, project names, and test coverage.

**Validation:**

- TypeScript typecheck: passed.
- Edge and Chromium UI tests: 26/26 passed.
- `git diff --check`: passed.

**Decision:** Retain shared UI project settings to reduce configuration duplication and prevent configuration drift.

**Limitation:** Firefox and WebKit were not locally validated as part of this change.

## 4.14 PostgreSQL Database Automation and Data Validation

**Context**

The framework previously validated Saleor behavior through API and UI tests but lacked direct database-level validation.

**Decision**

Introduce a dedicated PostgreSQL test layer using the `pg` Node.js client and a read-only connection pool.

The database test project validates:
- PostgreSQL connectivity and read-only session configuration.
- Saleor API product and variant data against corresponding PostgreSQL records.
- Channel listing currency consistency, positive prices, and purchase availability.

The database tests use a dedicated Playwright project named `db` and run in GitHub Actions after API tests.

**Validation**

- Local TypeScript typecheck passed.
- Local PostgreSQL database tests passed: 2/2.
- GitHub Actions run `51607491929` passed.
- PostgreSQL CI test step passed.
- Full CI workflow completed successfully in 7 minutes and 7 seconds.
- Overall framework coverage: 83 test executions across 57 unique scenarios.

**Limitation**

Product and variant identity fields are compared between the GraphQL API and PostgreSQL. Channel listing price, currency, and availability are validated directly against PostgreSQL because the public GraphQL query used in this test does not expose the restricted `channelListings` field without authentication.

**Outcome**

PostgreSQL automation is now integrated into the regression pipeline, adding database-level validation while preserving the existing API, UI, and integration test layers.

## 4.15 Checkout API Workflow Automation

**Context**

The framework had API, UI, integration, and database coverage, but lacked focused API automation for the checkout workflow.

**Decision**

Add nine checkout API scenarios in `tests/api/orders.spec.ts` (API-042–049 and API-051). Coverage includes guest checkout creation, shipping details, delivery method selection, cart quantities and variants, checkout retrieval, line updates and removal, email and shipping-address updates, and invalid email validation.

API-042 also verifies payment gateway initialization. This does not constitute payment transaction processing or order completion; those capabilities remain outside the current scope.

**Validation**

- Checkout API test file: 9/9 passed.
- TypeScript typecheck: passed.
- Supported local regression: 66/66 executions passed across API, Chromium UI, integration, and database projects.
- Full Saleor QA CI passed, including Firefox and WebKit (run `51621941067`). Local Windows execution remains blocked by missing browser dependencies.

**Outcome**

The framework now has focused API coverage for key guest checkout operations without expanding into redundant scenarios. The expanded suite passed the full cross-browser Saleor QA CI workflow (run `51621941067`).

## 4.16 Python Playwright JSON Report Analyzer

**Context**

The framework generated Playwright JSON reports but did not have a dedicated utility for summarizing test outcomes and identifying failures across projects.

**Decision**

Introduce a Python-based report analyzer at `scripts/analyze_playwright.py`, using the Python standard library without additional third-party dependencies.

The analyzer:
- Recursively collects test results from Playwright JSON reports.
- Classifies passed, failed, flaky, skipped, and unknown outcomes.
- Summarizes results by project.
- Extracts failure messages and root-level errors.
- Generates a Markdown report at `reports/playwright-analysis.md`.

Three Python unit tests validate outcome classification, project-level counting, and failure-message reporting.

The package scripts are:
- `pnpm test:python` — execute Python analyzer unit tests.
- `pnpm analyze:report` — generate the Markdown analysis report.

GitHub Actions configures Python 3.12, executes the Python unit tests, analyzes the generated Playwright report, and uploads the Markdown analysis as an artifact.

**Validation**

- Python unit tests: 3/3 passed.
- TypeScript typecheck: passed.
- Local connected regression: 66/66 passed across API, Chromium UI, integration, and database projects.
- Analyzer output: 66 passed, zero failed, zero flaky, zero skipped, zero unknown.
- Git whitespace validation: passed.
- Commit `7c9b3f1` pushed to `main`.
- GitHub Actions run `52273458271`: success.

**Limitation**

The local 66-test connected regression report is separate from the CI report. The CI analyzer currently analyzes the final generated Playwright JSON report from the cross-browser UI test step; it does not aggregate all API, database, integration, and browser test executions.

**Outcome**

The framework now includes a reusable Python QA utility for automated test-result analysis, with unit-test coverage and GitHub Actions integration.

## 4.17 Deterministic Playwright Failure Classification

**Context**

The Python Playwright report analyzer summarized test outcomes and failure messages but did not categorize failures consistently for faster triage.

**Decision**

Introduce a standard-library failure classifier at `scripts/failure_classifier.py` and integrate it into `scripts/analyze_playwright.py`.

The classifier supports these categories:

- Assertion: expected-versus-actual mismatches and assertion errors.
- Timeout: test and locator timeout messages.
- Network: connection failures, DNS errors, and network exceptions.
- Authentication: unauthorized responses and credential-related errors.
- Database: PostgreSQL, connection-pool, SQLSTATE, and related database errors.
- Environment: missing configuration, environment variables, and files.
- Unknown: fallback when no supported pattern matches.

Database patterns receive explicit precedence over authentication patterns to avoid misclassifying PostgreSQL SCRAM errors.

The analyzer adds failure categories, matched pattern evidence, and heuristic confidence to its Markdown output. Confidence is based on the number of matched patterns; it is not a probability or a confirmed root-cause determination.

The classifier is diagnostic only. It does not alter Playwright's original test status or pass/fail result.

**Validation**

- Python unit tests: 14/14 passed.
- Synthetic analyzer integration: 6/6 failure categories correctly classified.
- Synthetic report: 6 failed tests correctly analyzed.
- Existing Playwright report: 66 passed, zero failed.
- TypeScript typecheck: passed.
- Git whitespace validation: passed.

**Limitations**

The classifier relies on error-text patterns. Unrecognized messages remain categorized as unknown. AI-assisted explanations, external model integration, and automated remediation are not part of this implementation.

**Outcome**

The framework now provides deterministic failure categorization and evidence-based diagnostic summaries as a foundation for the next AI-assisted QA milestone.


## 4.18 AI-Assisted Failure Explanation Prototype

**Context**

Deterministic failure classification provides structured diagnostic evidence. The next improvement is to support optional AI-generated explanations without allowing AI to determine test outcomes.

**Decision**

Implement an optional AI explanation client in `scripts/ai_failure_explainer.py` and integrate it into `scripts/analyze_playwright.py`.

**Implementation**

- Use the OpenAI Responses API with Python standard-library HTTP functionality.
- Keep AI explanations disabled by default.
- Limit requests to a configurable maximum of five failures.
- Sanitize diagnostic inputs before transmission.
- Set response storage to false in API requests.
- Handle missing credentials, request failures, and invalid responses gracefully.
- Keep AI output advisory; deterministic Playwright results remain authoritative.

**Validation**

- Seven AI client unit tests.
- Four analyzer integration tests.
- Twenty-five Python tests passed overall.
- Existing Playwright analysis reported 66 passed and zero failed.
- API behavior was validated with mocked responses; no live API request was made.
- GitHub Actions run 52297043302 succeeded for commit 927643c56223e84aee5cca95abd0f1e3678c729c.

**Limitations**

No OpenAI API key or paid API access is configured. Live model behavior, account access, and actual API responses remain unverified. No GitHub Actions secret or live CI API integration has been enabled.

**Outcome**

The framework now contains a payment-free, mock-tested AI integration prototype. This establishes the implementation foundation for future AI-assisted QA while preserving deterministic test outcomes and avoiding paid API dependencies.
