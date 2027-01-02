# Engineering Decisions & Lessons Learned

## Purpose

This document records the significant engineering decisions, implementation challenges, troubleshooting findings, and technical trade-offs behind the E-Commerce QA Automation Framework.

It focuses on why solutions were implemented, how problems were investigated, and what was verified. It complements the README by documenting the engineering process rather than repeating the project overview.

## 1. Project Context

The framework validates the Saleor e-commerce platform and its Next.js storefront.

| Component | Technology |
|---|---|
| Backend | Saleor Platform 3.23 |
| Storefront | Saleor Paper / Next.js |
| API | GraphQL |
| Database | PostgreSQL 15 |
| Cache | Valkey 8.1 |
| Automation | Playwright |
| Framework language | TypeScript |
| QA analysis | Python |
| Workflow orchestration | n8n |
| Historical storage | SQLite |
| CI/CD | GitHub Actions |
| Containers | Docker / Docker Compose |
| Local OS | Windows 11 |
| CI environment | Ubuntu GitHub-hosted runners |

Saleor Platform, Saleor Paper, and the QA framework are maintained as separate repositories.

## 2. Test Architecture Decisions

### 2.1 Reusable GraphQL API client

**Decision:** Centralize GraphQL request execution in `src/api/graphql-client.ts`.

**Reason:** Individual tests should focus on application behavior rather than duplicate request construction, endpoint configuration, and response handling.

**Outcome:** The framework supports reusable API testing, typed responses, GraphQL error handling, and optional response extensions.

### 2.2 Separate test projects

**Decision:** Organize tests into dedicated Playwright projects.

- `api` — GraphQL API validation and checkout operations.
- `ui` — Microsoft Edge local storefront testing.
- `ui-chromium` — Chromium browser testing.
- `ui-firefox` — Firefox browser testing.
- `ui-webkit` — WebKit browser testing.
- `integration` — API/UI product variant consistency.
- `db` — PostgreSQL connectivity and data validation.

**Reason:** Different test layers have different setup requirements and validation objectives.

**Outcome:** Test suites can run independently or through combined regression commands.

### 2.3 Cross-browser execution

**Decision:** Use Playwright-managed Chromium, Firefox, and WebKit in GitHub Actions, with Microsoft Edge available for local Windows testing.

**Reason:** Windows Smart App Control blocked Playwright-managed Chromium executables on the local development machine.

Rather than weakening Windows security controls, the local UI project was configured to use the installed Microsoft Edge browser.

**Outcome:**
- Edge is available for local Windows testing.
- Chromium, Firefox, and WebKit execute in Linux CI.
- The same UI scenarios can be exercised across the three CI browser engines.

**Limitation:** Linux WebKit execution does not establish native macOS Safari compatibility.

### 2.4 Stable and dynamic test data

**Decision:** Avoid unnecessary hardcoded assumptions about seeded product prices and promotional data.

**Problem:** An early UI test expected a product price of `$20.00`, while Saleor displayed `$12.00` because of a promotion.

The same assertion failed across all three browser engines.

**Resolution:** Replace the fixed price expectation with an assertion that validates the displayed currency format.

Similar dynamic-price handling was applied to cart quantity tests.

**Lesson:** Tests should validate intended application behavior rather than assume mutable catalog values remain constant.

### 2.5 Accessible and component-scoped locators

**Decision:** Prefer role-based and accessible-name locators, scoped to the relevant UI component.

**Problem:** Discounted product variants exposed accessible names such as `Size M, 50% off`, making an exact `Size M` match unreliable.

**Resolution:** Use partial accessible-name matching while retaining role-based selection and verify the selected state through `aria-pressed` and URL changes.

Cart tests also scope price and action locators to the relevant cart item.

**Lesson:** Accessible locators improve maintainability, but tests must account for the actual accessible names exposed by the application.

### 2.6 Cart and checkout validation

**Decision:** Test meaningful shopping workflows rather than limiting UI coverage to page navigation.

Coverage includes:
- Adding products to the cart.
- Increasing and decreasing quantities.
- Verifying updated cart totals.
- Removing products and validating the empty state.
- Guest checkout email validation.
- Product variant selection and URL updates.
- Adding a selected product variant to the cart.

Checkout API automation separately validates guest checkout creation, retrieval, line management, email and shipping information, and related validation behavior.

**Limitation:** Payment gateway initialization is tested, but payment transaction processing and completed order fulfillment are outside the current scope.

## 3. Database and Integration Decisions

### 3.1 PostgreSQL automation

**Decision:** Introduce a dedicated database test layer using the Node.js `pg` client and a read-only connection pool.

**Validation includes:**
- PostgreSQL connectivity.
- Read-only session configuration.
- Product and variant data consistency between Saleor GraphQL and PostgreSQL.
- Channel listing currency, positive prices, and purchase availability.

**Reason:** API and UI tests alone do not establish that underlying database records are consistent.

**Outcome:** Database tests run through a dedicated Playwright project and are included in CI.

### 3.2 API/UI integration testing

**Decision:** Keep API/UI integration testing separate from ordinary API and browser tests.

The product variant integration scenario:
1. Retrieves product variant information through the Saleor GraphQL API.
2. Selects the corresponding variant in the storefront.
3. Verifies the selected variant and URL.
4. Compares the storefront variant identifier with the API result.

**Reason:** This validates consistency between backend data and user-facing behavior without duplicating the scenario across every browser engine.

**Limitation:** This is product variant integration coverage, not a general end-to-end database integration suite.

### 3.3 Reproducible database initialization

**Decision:** Initialize Saleor test data through the application's standard migration and population commands.

CI performs database initialization before starting the API and storefront.

The seed command uses `--withoutimages` because the current regression suite does not require generated product images.

**Validation:** Two experimental CI runs demonstrated lower observed seed durations than the previous baseline, while preserving the regression tests.

**Trade-off:** Future image-dependent scenarios must reassess this configuration.

## 4. Environment and Dependency Decisions

### 4.1 PostgreSQL host port conflict

**Problem:** An existing Windows PostgreSQL installation occupied the default host port.

**Resolution:** A local-only Docker Compose override maps container port 5432 to host port 5433:

`127.0.0.1:5433:5432`

**Reason:** Keep local machine-specific settings separate from the reproducible application and CI configuration.

### 4.2 Independent package manager versions

The QA framework and Saleor storefront declare different pnpm versions.

| Project | pnpm |
|---|---|
| QA framework | 11.29.1 |
| Saleor storefront | 10.28.1 |

**Problem:** The initial CI setup attempted to initialize both projects through a single package manager action, resulting in a version conflict.

**Resolution:** Install the storefront dependencies using its explicitly declared pnpm version:

`npx --yes pnpm@10.28.1 install --frozen-lockfile`

The QA framework continues using pnpm 11.29.1.

**Lesson:** Independent repositories in a shared CI workspace must retain their own dependency and package manager requirements.

### 4.3 Storefront startup dependencies

**Problem:** Storefront dependency installation succeeded, but the startup process could not locate pnpm.

**Resolution:** Expose the required pnpm version to the startup process and its lifecycle scripts using:

`nohup npx --yes --package=pnpm@10.28.1 pnpm dev`

**Lesson:** Installing a tool in one CI step does not guarantee that it will be available to subsequent steps or background processes.

### 4.4 Pinned application revisions

**Decision:** Pin the Saleor Platform and storefront revisions used by CI.

**Reason:** Prevent uncommitted local changes and upstream updates from silently changing the application under test.

**Outcome:** CI uses explicitly selected upstream revisions instead of depending on local working-tree state.

## 5. CI/CD Engineering Decisions

### 5.1 Automated environment provisioning

**Decision:** Use GitHub Actions to provision the application under test and execute the regression pipeline.

The workflow:
- Checks out the QA framework and pinned application revisions.
- Installs the required runtime and dependencies.
- Starts PostgreSQL, Valkey, and supporting services.
- Applies migrations and populates test data.
- Starts and checks the Saleor API.
- Starts and checks the storefront.
- Installs Playwright browsers.
- Executes TypeScript validation and automated tests.
- Uploads reports and diagnostic artifacts.

**Triggers:** Push to `main`, pull requests targeting `main`, and manual workflow dispatch.

### 5.2 CI workflow validation

**Decision:** Validate GitHub Actions configuration using `actionlint`.

An early validation identified ShellCheck warnings caused by unused Bash retry-loop variables.

**Resolution:** Convert the retry logic to arithmetic loops that explicitly reference the loop counter.

**Lesson:** Valid YAML does not automatically mean a valid or maintainable CI workflow. Workflow syntax and embedded shell scripts should also be validated.

### 5.3 Browser caching

**Decision:** Cache Playwright browser binaries using `actions/cache@v5`.

**Implementation:**
- Cache location: `~/.cache/ms-playwright`
- Cache key incorporates the operating system and lockfile hash.
- Browser installation and system dependency setup are retained.

**Observed results:**

| CI run | Result | Duration |
|---|---|---:|
| 50828211614 | Initial baseline | 5m38s |
| 51271905320 | Cache populated | 5m25s |
| 51273079087 | Cache restored | 4m56s |

The successful cache-hit run was 42 seconds faster than the original baseline.

**Decision:** Retain browser caching as a validated CI optimization.

**Limitation:** This is an overall workflow comparison, not an isolated measurement of browser installation time.

### 5.4 PostgreSQL migration performance investigation

**Objective:** Investigate the time required to initialize the Saleor database.

A diagnostic run measured Django migration execution at approximately 125 seconds.

A subsequent experiment disabled PostgreSQL synchronous commit for the disposable CI migration process.

| Measurement | Duration |
|---|---:|
| Previous migration baseline | 152 seconds |
| Experiment | 167 seconds |

**Decision:** Revert the experiment because it increased the measured duration.

The default PostgreSQL synchronous commit behavior was retained.

**Lesson:** Performance optimizations must be supported by measurements. A theoretically faster configuration should not be retained when actual results show no benefit.

### 5.5 Failure diagnostics

**Decision:** Retain Playwright screenshots and traces on failure.

Configuration:
- `trace: 'retain-on-failure'`
- `screenshot: 'only-on-failure'`

**Validation:** A controlled local failure generated both a screenshot and a trace archive.

**Reason:** Failure diagnostics provide evidence for investigating browser state, DOM behavior, and test execution without requiring every test to record video.

## 6. Python QA Analysis and Failure Intelligence

### 6.1 Playwright JSON report analyzer

**Decision:** Introduce a standard-library Python analyzer at `scripts/analyze_playwright.py`.

Capabilities:
- Parse Playwright JSON reports.
- Summarize passed, failed, flaky, skipped, and unknown outcomes.
- Group results by project.
- Extract failure messages and diagnostic information.
- Generate a Markdown analysis report.

**Reason:** Raw test reports are useful for execution history, but structured summaries make failures easier to review and investigate.

### 6.2 Deterministic failure classification

**Decision:** Introduce `scripts/failure_classifier.py`.

Supported categories:
- Assertion
- Timeout
- Network
- Authentication
- Database
- Environment
- Unknown

The classifier uses error-message patterns and records matched evidence.

Database patterns receive precedence over authentication patterns to avoid misclassifying certain PostgreSQL authentication errors.

**Limitation:** Classification is heuristic. Its confidence score is not a statistical probability or confirmed root-cause determination.

The classifier does not change Playwright's original test result.

### 6.3 AI-assisted failure explanation prototype

**Decision:** Implement optional AI-assisted explanations through `scripts/ai_failure_explainer.py`.

Implementation:
- Uses the OpenAI Responses API.
- Uses Python standard-library HTTP functionality.
- Disabled by default.
- Limits the number of analyzed failures.
- Sanitizes diagnostic input.
- Requests non-stored responses.
- Handles missing credentials and request failures.
- Keeps AI explanations advisory.

**Validation:** Client and analyzer integration behavior was tested using mocked responses. Python unit tests passed.

**Limitations:**
- No live OpenAI API request has been made.
- No API key or paid API access is configured.
- No GitHub Actions secret or live CI integration is enabled.
- AI output does not determine whether a test passes or fails.

**Decision:** Retain the prototype as an optional extension, not a production dependency.

## 7. n8n Workflow Orchestration

### 7.1 Architecture decision

**Objective:** Extend the framework beyond test execution into automated QA result processing, historical storage, and failure management.

**Decision:** Integrate n8n as a separate workflow orchestration layer.

Supporting services:
- QA Analysis Service — exposes Python report analysis through HTTP.
- QA History Service — stores and retrieves QA execution history.
- SQLite — provides persistent local historical storage.
- HTML dashboard — presents historical QA metrics.

The services are containerized through Docker Compose.

### 7.2 Scheduled CI analysis workflow

The `Saleor QA CI Automation & Failure Intelligence` workflow:

1. Retrieves GitHub Actions workflow runs.
2. Retrieves previously processed run history.
3. Merges run information and history.
4. Filters completed runs.
5. Excludes previously processed runs.
6. Retrieves and extracts CI artifacts.
7. Consolidates Playwright reports.
8. Sends reports to the Python analysis service.
9. Builds the QA result.
10. Stores the result in historical storage.
11. Finalizes the QA result.
12. Searches for existing GitHub failure issues and creates an issue when appropriate.

**Engineering decisions:**
- Scheduled processing uses execution history to avoid duplicate processing.
- Python analysis remains in a dedicated service rather than embedding the analyzer in n8n.
- Historical records are stored independently of GitHub Actions artifact retention.
- Existing failure issues are checked before creating new ones.

**Validation:** Scheduled processing, report analysis, history storage, and duplicate-run filtering were verified. A successful scheduled execution processed a 39-test CI report with all tests passing.

**Limitation:** The failure-issue creation branch is configured but has not been runtime-validated with an actual failed CI run. No deliberate CI failure was introduced to test it.

### 7.3 Historical dashboard

The `Saleor QA Historical Dashboard` workflow retrieves historical summary and daily trend information and builds the dashboard data.

**Verified capabilities:**
- Total QA runs.
- Total tests.
- Passed, failed, flaky, and skipped results.
- Pass rate.
- Daily test trends.

The local dashboard is available at:

`http://localhost:8001/dashboard`

A verified historical snapshot contained five runs and 429 successful test executions.

**Limitation:** Historical metrics represent the records stored at the time of verification, not a guaranteed current live CI total.

### 7.4 Deployment and service configuration

**Decision:** Keep n8n, the analysis service, and history service in separate containers.

The services communicate through Docker Compose networking. Local service ports are bound to loopback interfaces.

The history service uses a persistent Docker volume for SQLite data.

**Reason:** Separation improves maintainability and allows analysis, orchestration, and historical storage to evolve independently.

**Operational consideration:** The original n8n deployment uses fixed container and volume names. Running another copy of the Compose stack can conflict with the active deployment.

## 8. Current Coverage and Verified Capabilities

The framework currently includes:

| Test layer | Coverage |
|---|---:|
| API | 50 test cases |
| UI | 13 unique scenarios |
| Integration | 1 scenario |
| Database | 2 scenarios |

UI scenarios are configured across the default UI project, Chromium, Firefox, and WebKit. Browser executions should not be confused with unique test scenarios.

Additional verified capabilities include:

- TypeScript type checking.
- Python report analysis and failure classification.
- Mock-tested AI explanation integration.
- GitHub Actions CI/CD.
- Playwright failure screenshots and traces.
- Scheduled n8n CI processing.
- Historical QA storage and dashboard.
- GitHub failure issue lookup and configured issue creation.

The Python analyzer currently analyzes the final generated Playwright JSON report from the cross-browser UI CI step. It does not aggregate every separate API, integration, and database CI test step.

## 9. Known Limitations and Future Improvements

The following are outstanding improvements rather than claims of existing functionality:

1. Aggregate API, UI, integration, and database results into a unified CI analysis report.
2. Runtime-validate GitHub failure issue creation using a safe controlled test environment.
3. Extend historical reporting with additional trends and failure-category metrics.
4. Expand product variant, checkout, and order lifecycle coverage where additional scenarios provide meaningful value.
5. Validate native Safari on macOS if operating-system-specific browser coverage becomes necessary.
6. Evaluate Windows CI execution separately from the existing local Edge setup.
7. Perform live AI API validation only when credentials and an appropriate usage budget are available.
8. Improve migration performance based on measured individual migration timings.
9. Extend database assertions and API/UI/database consistency coverage.

## 10. Documentation Maintenance Policy

Update this document when a change introduces:

- A significant architectural or technical decision.
- A confirmed environment or compatibility issue.
- A meaningful troubleshooting finding.
- A validated performance improvement or unsuccessful experiment.
- A change in test architecture or coverage.
- A newly implemented capability or verified limitation.

Historical test counts, CI run identifiers, and performance measurements should remain clearly associated with their original validation period.

Only verified results should be described as successful. Configured but untested features, mocked integrations, and proposed improvements must remain explicitly distinguished from completed functionality.

The objective is to maintain a useful engineering decision record that demonstrates technical reasoning, implementation discipline, troubleshooting ability, and awareness of system limitations.
