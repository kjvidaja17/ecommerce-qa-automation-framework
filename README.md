# E-Commerce QA Automation Framework

[![Saleor QA CI](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml/badge.svg)](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml)

An independent QA automation portfolio project using Saleor Platform and Saleor Paper as applications under test.

## Project Objectives

- Develop reusable API and UI automation.
- Validate GraphQL behavior and e-commerce workflows.
- Apply positive, negative, boundary, and integration testing.
- Build on database testing with integrated API/UI/database workflows and AI-assisted QA.

## Application Under Test

| Component | Technology |
|---|---|
| Backend | Saleor Platform 3.23 |
| Storefront | Saleor Paper / Next.js |
| API | Saleor GraphQL |
| Database | PostgreSQL 15 |
| Cache | Valkey 8.1 |

## Technology Stack and Tools

| Category | Technology |
|---|---|
| Automation | Playwright |
| Programming | TypeScript, Python (planned) |
| API | GraphQL |
| Runtime | Node.js |
| Package Manager | pnpm |
| Environment | Docker Engine, Docker Compose |
| Database | PostgreSQL |
| Scripting | PowerShell |
| Version Control | Git, GitHub |
| Local UI Browser | Microsoft Edge |
| Additional UI Browser Engines | Chromium, Firefox, WebKit (CI-verified on Ubuntu) |

## Implemented Test Coverage

### API Automation â€” 41 Tests

- Shop and product retrieval.
- Forward and backward pagination.
- Pagination boundaries and cursor validation.
- Product search and filtering.
- Compound AND and OR filtering.
- Multiple-value filtering using oneOf.
- Ascending and descending name sorting.
- GraphQL validation and negative testing.

Test files:

- `tests/api/shop.spec.ts`
- `tests/api/products.spec.ts`
- `tests/api/graphql-validation.spec.ts`

### Storefront UI Automation â€” 13 Unique Test Cases

- UI-001: Storefront homepage loading.
- UI-002: Featured product visibility.
- UI-003: Featured product navigation to details.
- UI-004: Featured collection product links.
- UI-005: Product listing page.
- UI-006: Multiple product detail page validation.
- UI-007: Cart addition and quantity update.
- UI-008: Cart quantity decrease and original line price restoration.
- UI-009: Cart item removal and empty cart state.
- UI-010: Required guest checkout email validation.
- UI-011: Invalid guest checkout email validation.
- UI-012: Product size selection and variant URL updates.
- UI-013: Adds the selected product variant to the cart.

Test file: `tests/ui/storefront.spec.ts`

Coverage includes storefront navigation, catalog discovery, product details, cart lifecycle interactions, guest checkout email validation, and product variant selection.


### API/UI Integration Automation — 1 Test

- INT-001: Retrieves product variants from the Saleor GraphQL API, selects Size M in the storefront, and verifies that the selected variant ID matches the API response.

Test file: `tests/integration/product-variant.spec.ts`

This test connects backend product data with actual storefront behavior. It runs once in the dedicated Chromium integration project rather than being repeated across the UI browser matrix.

### PostgreSQL Database Automation - 2 Tests

- DB connectivity test: verifies the Saleor PostgreSQL connection and read-only session.
- DB-001: compares API product and variant identity data with PostgreSQL, then validates channel listing currency, positive price, and purchase availability directly in the database.

Test files: `tests/db/database.spec.ts` and `tests/db/product-data.spec.ts`.

The database tests run in the dedicated `db` Playwright project and are included in the GitHub Actions workflow.

## Project Structure

- `docs/`: Local environment documentation.
- `src/api/`: Reusable GraphQL client.
- `src/db/`: Read-only PostgreSQL database client.
- `tests/api/`: API automation.
- `tests/ui/`: Storefront UI automation.
- `tests/integration/`: API/UI integration automation.
- `tests/db/`: PostgreSQL connectivity and data validation.

## Framework Architecture

The framework uses Playwright Test and TypeScript to organize API and storefront UI automation into separate execution projects.

### Architecture Overview

The framework separates reusable API request logic, API tests, API/UI integration tests, PostgreSQL database tests, storefront UI tests, configuration, and engineering documentation.

### Component Responsibilities

| Component | Responsibility |
|---|---|
| `src/api/graphql-client.ts` | Reusable typed GraphQL request execution and response parsing |
| `tests/api/` | GraphQL functional, validation, and negative testing |
| `tests/ui/` | Storefront navigation, product, cart, checkout validation, and variant interactions |
| `tests/integration/` | Validates storefront behavior against data returned by the Saleor GraphQL API |
| `src/db/` | Read-only PostgreSQL connection pool and query helper |
| `tests/db/` | PostgreSQL connectivity and API/database product-variant validation |
| `playwright.config.ts` | Test discovery, environment URLs, browser projects, retries, and reporting |
| `docs/` | Environment setup and engineering decisions |

### Execution Architecture

The Playwright configuration defines seven projects:

- `integration` — API/UI integration tests.
- `db` - PostgreSQL database tests.
- `api` — GraphQL API automation.
- `ui` — Storefront UI automation using Microsoft Edge.
- `ui-chromium` — Playwright Chromium.
- `ui-firefox` — Firefox.
- `ui-webkit` — WebKit.

The same UI test suite is reused across the four browser projects. API tests and the dedicated API/UI integration test execute independently.

### Test Diagnostics

The framework generates Playwright HTML reports and retains traces and screenshots on failure. Results are stored under `test-results/` and uploaded as GitHub Actions artifacts.

### Environment Configuration

The API and storefront base URLs can be overridden using `SALEOR_API_URL` and `SALEOR_STOREFRONT_URL`, allowing different environments to be targeted without changing test implementation.

## Local Environment Setup

### Prerequisites

- Node.js 24.x
- pnpm 11.29.1
- Docker Engine and Docker Compose
- Saleor Platform and Saleor Paper running locally
- Microsoft Edge for local UI automation

See [Local Environment Setup](docs/LOCAL-ENVIRONMENT-SETUP.md) for installation, configuration, and startup instructions.

### Application URLs

| Application | Local URL |
|---|---|
| GraphQL API | `http://localhost:8000/graphql/` |
| Storefront | `http://localhost:3000/en/default-channel` |
| Admin Dashboard | `http://localhost:9000` |
| PostgreSQL | `localhost:5433` |

### Install Dependencies

    pnpm install --frozen-lockfile

### Run API Tests

    pnpm test:api

### Run UI Tests in Microsoft Edge

    pnpm test:ui

### Run UI Tests in Additional Browser Engines

Run each browser project individually:

    pnpm test:ui:chromium
    pnpm test:ui:firefox
    pnpm test:ui:webkit

Run all three additional browser projects:

    pnpm test:ui:engines

The additional browser projects require their corresponding Playwright browser binaries to be installed.

### Run TypeScript Validation

    pnpm typecheck

### View Playwright Report

    pnpm report
### Failure Diagnostics

Playwright retains execution traces on failure and captures screenshots only when a test fails.

- Screenshots and trace files are stored under `test-results`.
- Open the HTML report with `pnpm report`.
- Inspect recorded execution details with the Playwright trace viewer.

GitHub Actions uploads the HTML report and available test results as the `saleor-qa-test-results` artifact, retained for 14 days.

## Playwright Configuration

The framework uses seven separate Playwright projects:

| Project | Test Location | Browser / Engine | Base URL |
|---|---|---|---|
| `api` | `tests/api/` | No browser | `localhost:8000` |
| `integration` | `tests/integration/` | Chromium | Saleor API and storefront |
| `db` | `tests/db/` | Chromium | PostgreSQL and Saleor API |
| `ui` | `tests/ui/` | Microsoft Edge | `localhost:3000` |
| `ui-chromium` | `tests/ui/` | Playwright Chromium | `localhost:3000` |
| `ui-firefox` | `tests/ui/` | Firefox | `localhost:3000` |
| `ui-webkit` | `tests/ui/` | WebKit | `localhost:3000` |

The API, integration, database, and UI suites can be executed independently.

The existing `pnpm test:ui` command uses the locally installed Microsoft Edge browser through Playwright's `msedge` channel.

### Browser Execution Status

| Browser Project | Configuration | Verified Execution |
|---|---|---|
| Microsoft Edge (`ui`) | Configured | Local Windows execution; 7/7 tests passed |
| Playwright Chromium (`ui-chromium`) | Configured | Local Windows execution; 13/13 passed; CI Ubuntu; 13/13 passed |
| Firefox (`ui-firefox`) | Configured | GitHub Actions on Ubuntu; 13/13 passed |
| WebKit (`ui-webkit`) | Configured | GitHub Actions on Ubuntu; 13/13 passed |

GitHub Actions CI run `51541793124` passed all 13 UI scenarios across Chromium, Firefox, and WebKit (39/39 executions). All 41 API tests and TypeScript typecheck also passed.

Microsoft Edge remains the local Windows browser through Playwright's `msedge` channel. Local Firefox and WebKit execution are not claimed as verified on this Windows environment.

WebKit on Linux provides browser-engine coverage. It does not establish compatibility with the branded Safari browser on macOS. Windows CI and native macOS Safari validation remain future work.
### Checkout API Automation - 9 Tests

Milestone 9 adds nine checkout API scenarios (API-042–049 and API-051):

- Guest checkout creation with shipping details, delivery method selection, and payment gateway initialization.
- Checkout creation with multiple product quantities and variants.
- Checkout retrieval and cart-content validation.
- Checkout line quantity updates and removal.
- Checkout email and shipping-address updates, including persistence validation.
- Invalid guest email rejection.

The payment gateway initialization coverage does not represent completed payment transaction processing or order completion. Those remain future work.

Local validation:
- TypeScript typecheck passed.
- Supported local regression passed: 66/66 executions across API, Chromium UI, integration, and database projects.
- Firefox and WebKit passed in GitHub Actions CI; local Windows execution remains blocked by missing browser dependencies.
## Continuous Integration

GitHub Actions runs the Saleor QA workflow defined in `.github/workflows/saleor-qa.yml`.

The workflow runs on:

- Pushes to `main`.
- Pull requests targeting `main`.
- Manual workflow dispatch.

The Ubuntu CI job checks out pinned Saleor Platform and Saleor Paper revisions, installs each project's dependencies using its declared pnpm version, initializes PostgreSQL and Saleor, starts the storefront, and runs the regression suite.

The 83-execution result below is the previously verified Milestone 8 CI baseline (run `51607491929`). Milestone 9's expanded 50-test API suite has passed local regression and the full cross-browser Saleor QA CI workflow (run `51621941067`).
### Verified CI Coverage

| Validation | Result |
|---|---:|
| API test executions | 41 passed |
| Chromium UI executions | 13 passed |
| Firefox UI executions | 13 passed |
| WebKit UI executions | 13 passed |
| API/UI integration executions | 1 passed |
| PostgreSQL database executions | 2 passed |
| Total test executions | **83 passed** |
| Unique test scenarios | **57** |
| TypeScript typecheck | Passed |

The workflow completed 41 API, 1 API/UI integration, 2 PostgreSQL database, and 39 cross-browser UI test executions. This represents 83 test executions across 57 unique scenarios.
The latest successful CI verification is [CI run 52273458271](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/52273458271).

Playwright HTML reports and test results are uploaded as GitHub Actions artifacts and retained for 14 days.

The CI workflow validates Chromium, Firefox, and WebKit on Ubuntu. It does not currently run Microsoft Edge on Windows or native Safari on macOS.

## Project Status

### Implemented

- Local Saleor application environment.
- Reusable GraphQL API request helper.
- 50 automated API tests.
- 1 API/UI integration test, validated locally and in GitHub Actions.
- 13 unique automated storefront UI test cases.
- Product homepage, collection, listing, and detail page validation.
- Cart addition, quantity increase/decrease, line price calculation, and item removal workflows.
- Guest checkout required-email and invalid-email validation.
- Product size selection, variant URL validation, and selected-variant cart addition.
- Separate API, integration, database, and UI Playwright projects.
- Four configured UI browser projects: Microsoft Edge, Chromium, Firefox, and WebKit.
- Locally verified Microsoft Edge UI automation.
- Locally verified Chromium UI execution, including UI-013 and INT-001.
- GitHub Actions CI workflow with pinned Saleor revisions.
- Automated database migration and Saleor test-data initialization in CI.
- Read-only PostgreSQL database automation and API/database product-variant validation.
- TypeScript validation.
- Playwright report and test-result artifact upload.
- Python Playwright JSON report analyzer with unit tests and CI integration.
- Deterministic Playwright failure classification across six categories.
- Milestone 11 completed: Python QA utilities and automated Playwright report analysis.
- CI verification: 41 API, 1 integration, 2 database, and 39 cross-browser UI executions (83 total executions across 57 unique scenarios).

### Project Roadmap

- Milestone 12: Platform and browser compatibility — completed.
- Milestone 13: AI-assisted QA — completed as a payment-free, mock-tested prototype; live API validation deferred.
- Milestone 14: AI-powered workflow automation using orchestration tools, APIs, and GitHub Actions.
- Milestone 15: Portfolio documentation, architecture presentation, and final release.
- Future functional extensions: payment transaction processing, order completion, and expanded customer/order coverage.

### AI Failure Explanation Prototype

The Python QA analyzer includes an optional AI-assisted failure explanation capability.

- Uses the OpenAI Responses API through Python standard-library HTTP support.
- Sends limited, sanitized diagnostic information.
- Supports configurable model selection.
- Keeps AI explanations disabled by default.
- Limits the number of failures submitted for explanation.
- Handles missing credentials and API errors without changing test outcomes.
- Uses mocked API responses for automated validation.

**Validation:** 25 Python unit tests passed; Playwright analysis reported 66 passed and zero failed; TypeScript check passed; GitHub Actions run `52297043302` succeeded for commit `927643c`.

**Limitation:** Live API execution has not been performed. No API key, paid API access, or GitHub secret is configured. The AI integration is therefore documented as a tested prototype, not a production-verified service.

## Engineering Documentation

- [Local Environment Setup](docs/LOCAL-ENVIRONMENT-SETUP.md) â€” application setup, configuration, and test execution.
- [Engineering Decisions, Observations & Lessons Learned](docs/ENGINEERING-DECISIONS.md) â€” project history, technical decisions, troubleshooting, and lessons learned.

## Disclaimer

This is an independent QA automation portfolio project using open-source software. Saleor Platform and Saleor Paper are used as applications under test.

## Test Execution Commands

| Command | Purpose |
|---|---|
| pnpm run test:api | API tests |
| pnpm run test:ui:local | Local Edge and Chromium UI tests |
| pnpm run test:ui:all | All four browser projects |
| pnpm run test:ui:firefox | Firefox UI tests |
| pnpm run test:ui:webkit | WebKit UI tests |
| pnpm run test:integration | Integration tests |
| pnpm run test:db | Database tests |
| pnpm run test:connected | Connected API, Chromium, integration and database regression |
| pnpm run typecheck | TypeScript validation |
| pnpm run report | Open the Playwright HTML report |

Note: test:ui:all requires all configured browsers and their dependencies. Use test:ui:local for local Edge and Chromium testing. Full cross-browser coverage is also verified through GitHub Actions CI.

### Python QA Utilities

The framework includes a Python-based Playwright JSON report analyzer.

- pnpm test:python — runs the analyzer's unit tests.
- pnpm analyze:report — analyzes playwright-report.json and generates `reports/playwright-analysis.md`.
- python scripts/analyze_playwright.py [input.json] --output [output.md] — supports custom input and output paths.

The analyzer uses Python's standard library and summarizes passed, failed, flaky, skipped, and unknown test outcomes, including project-level results and failure details.

Failed tests receive deterministic heuristic classifications: assertion, timeout, network, authentication, database, environment, or unknown. The Markdown report includes the category, matched evidence, and heuristic confidence (low, medium, or high). These classifications are diagnostic suggestions, not confirmed root causes, and do not change Playwright test outcomes.

Validation includes 14 Python unit tests and a synthetic six-failure report covering all six supported categories.

For a complete connected regression report, run pnpm run test:connected before pnpm run analyze:report. The local connected run produced 66 passed executions with zero failures.

CI currently analyzes the final generated Playwright JSON report from the cross-browser UI test step; it does not aggregate results from every separate CI test step.
