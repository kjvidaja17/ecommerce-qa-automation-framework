# Local Application Environment Setup

## Application Under Test

- Backend: Saleor Platform 3.23
- Storefront: Saleor Paper / Next.js

## Architecture

| Component | Local Address | Technology |
|---|---|---|
| GraphQL API | http://localhost:8000/graphql/ | Saleor / Django |
| Admin Dashboard | http://localhost:9000 | Saleor Dashboard |
| Customer Storefront | http://localhost:3000 | Paper / Next.js |
| Database | localhost:5433 | PostgreSQL 15 |
| Cache | localhost:6379 | Valkey 8.1 |
| Email Testing | http://localhost:8025 | Mailpit |
| Observability | http://localhost:16686 | Jaeger |

## Environment and Tool Versions

Host environment:

- Windows 11
- Windows PowerShell 5.1
- Docker Engine 29.10.1
- Docker Compose 5.8.1
- Node.js 24.15.0
- Microsoft Edge (installed locally)

Package managers:

| Project | Package Manager |
|---|---|
| Saleor Paper storefront | pnpm 10.28.1 |
| QA automation framework | pnpm 11.29.1 |

The QA automation framework uses Playwright with TypeScript. Its UI project currently runs through the locally installed Microsoft Edge browser.

PostgreSQL runs inside Docker on port 5432 and is exposed locally through 127.0.0.1:5433 to avoid conflicts with the existing Windows PostgreSQL installation.

## Storefront Configuration

The local, Git-ignored `.env` file in the Saleor storefront repository contains:

- NEXT_PUBLIC_SALEOR_API_URL=http://localhost:8000/graphql/
- NEXT_PUBLIC_DEFAULT_CHANNEL=default-channel
- NEXT_PUBLIC_STOREFRONT_URL=http://localhost:3000

The QA automation framework supports these optional environment variable overrides:

| Variable | Default |
|---|---|
| SALEOR_API_URL | http://localhost:8000 |
| SALEOR_STOREFRONT_URL | http://localhost:3000 |

Set overrides in the current PowerShell session when needed:

    $env:SALEOR_API_URL = "http://localhost:8000"
    $env:SALEOR_STOREFRONT_URL = "http://localhost:3000"

## Database Initialization

Database migrations completed successfully.

The Saleor sample database was populated with products, customers, orders, promotions, vouchers, gift cards, and checkout scenarios.

A local development administrator account was created. Credentials are intentionally excluded from this documentation.

## Starting the Local Application

Start the Saleor backend in a separate PowerShell terminal:

    Set-Location "$HOME\Projects\saleor-platform"
    docker compose up -d

Start the Paper storefront in another terminal:

    Set-Location "$HOME\Projects\saleor-storefront"
    pnpm dev

The backend and storefront must be running before executing the corresponding automated tests.

## QA Automation Framework Setup

From the QA automation repository:

    Set-Location "$HOME\Projects\ecommerce-qa-automation-framework"
    pnpm install --frozen-lockfile

The project uses the package manager version declared in `package.json`.

## Running Automated Tests

Run API tests:

    pnpm test:api

Run UI tests using Microsoft Edge:

    pnpm test:ui

Run the additional browser projects individually:

    pnpm test:ui:chromium
    pnpm test:ui:firefox
    pnpm test:ui:webkit

Run all three additional browser projects:

    pnpm test:ui:engines

The additional browser commands require their corresponding Playwright browser binaries to be installed.

Run TypeScript type checking:

    pnpm typecheck

Open the latest Playwright HTML report:

    pnpm report

API tests require the Saleor backend to be available.

UI tests require both the Saleor backend and Paper storefront to be available.

Playwright writes test results to `test-results` and the HTML report to `playwright-report`.
### Failure Diagnostics

The Playwright configuration enables:

- Trace retention on test failure.
- Screenshot capture only on test failure.

Inspect generated files under `test-results`. To inspect a trace, run:

    pnpm exec playwright show-trace <path-to-trace.zip>

Open the HTML report using:

    pnpm report

GitHub Actions uploads the HTML report and available test-result files as the `saleor-qa-test-results` artifact. Artifacts are retained for 14 days.

## Current Automated Test Coverage

### API

The API suite currently contains 41 tests covering:

- Shop queries.
- Product queries and product details.
- Product pagination and cursor boundaries.
- Product search, filtering, and sorting.
- GraphQL validation and invalid request scenarios.

### UI

The UI suite contains seven unique test cases:

| ID | Scenario |
|---|---|
| UI-001 | Storefront homepage loading |
| UI-002 | Featured product visibility |
| UI-003 | Featured product navigation to details |
| UI-004 | Featured collection product links |
| UI-005 | Product listing page |
| UI-006 | Multiple product detail pages |
| UI-007 | Add a product to the cart and update its quantity |

Test file: `tests/ui/storefront.spec.ts`.

### Browser Support

The Playwright configuration defines four UI projects:

| Project | Browser / Engine | Verified Execution |
|---|---|---|
| `ui` | Microsoft Edge (`msedge`) | Local Windows; 7/7 tests passed |
| `ui-chromium` | Playwright-managed Chromium | Local Windows; 7/7 tests passed; CI Ubuntu; 7/7 passed |
| `ui-firefox` | Firefox | GitHub Actions on Ubuntu; 7/7 passed |
| `ui-webkit` | WebKit | GitHub Actions on Ubuntu; 7/7 passed |

CI run `50828211614` successfully executed all seven UI scenarios in Chromium, Firefox, and WebKit (21/21 executions). The API tests and TypeScript typecheck also passed.

The `pnpm test:ui` command runs the Microsoft Edge project locally with one worker, as explicitly configured in `package.json`.

On this Windows environment, Smart App Control blocks the Playwright-managed Chromium executable. Microsoft Edge is used for local UI execution without disabling Windows security protections.

WebKit on Linux provides browser-engine coverage. It does not establish compatibility with the branded Safari browser running on macOS. Native macOS Safari validation and Windows CI execution have not yet been implemented.
## GitHub Actions CI

The workflow is defined in `.github/workflows/saleor-qa.yml`.

It runs automatically on pushes to `main` and pull requests targeting `main`. It can also be started manually through GitHub Actions using `workflow_dispatch`.

### CI Environment

| Component | Configuration |
|---|---|
| Runner | GitHub-hosted Ubuntu |
| Node.js | 24.x |
| Storefront package manager | pnpm 10.28.1 |
| QA framework package manager | pnpm 11.29.1 |
| API | Saleor GraphQL |
| Database | PostgreSQL 15 |
| Cache | Valkey 8.1 |
| UI engines | Chromium, Firefox, WebKit |

The workflow checks out pinned revisions of Saleor Platform and Saleor Storefront to reduce changes caused by upstream repository updates.

### CI Execution Sequence

1. Install Storefront dependencies.
2. Start PostgreSQL, Valkey, and supporting services.
3. Apply Saleor database migrations.
4. Populate the Saleor test database.
5. Start the Saleor API and verify GraphQL readiness.
6. Start the Storefront and verify its readiness.
7. Install QA framework dependencies and Playwright browsers.
8. Run TypeScript validation.
9. Execute API tests.
10. Execute Chromium, Firefox, and WebKit UI tests.
11. Upload Playwright reports and test results.
12. Stop services and remove temporary CI database volumes.

### Verified CI Results

The first successful complete CI run occurred on December 16, 2026.

| Validation | Result |
|---|---:|
| API tests | 41 passed |
| Chromium UI executions | 3 passed |
| Firefox UI executions | 3 passed |
| WebKit UI executions | 3 passed |
| Total test executions | **50 passed** |
| TypeScript typecheck | Passed |

There are 44 unique test cases: 41 API tests and 3 UI scenarios. Each UI scenario executes in three CI browser engines, producing 9 UI executions.

[View the first successful GitHub Actions run](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/49810079926). The latest successful verification is [CI run 49821016915](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/49821016915).

### Monitoring CI Runs

The GitHub CLI can be used to inspect workflow activity:

List recent CI runs:

    gh run list --workflow saleor-qa.yml --limit 5

View a specific run:

    gh run view <run-id>

Inspect a run's logs:

    gh run view <run-id> --log

Monitor a running workflow:

    gh run watch <run-id>

### Downloading Playwright Artifacts

The workflow uploads the Playwright HTML report and test results as a GitHub Actions artifact named `saleor-qa-test-results`.

Artifacts are retained for 14 days.

Download an artifact using:

    gh run download <run-id> --name saleor-qa-test-results --dir .ci\ci-artifacts

The downloaded directory contains the HTML report and available test-result data.

## Setup Verification

The local environment has previously passed these manual checks:

| Check | Result |
|---|---|
| Database migrations | Passed |
| GraphQL shop query | Passed |
| Dashboard HTTP response | 200 |
| Storefront homepage | HTTP 200 |
| GraphQL menu queries | Successful |
| Product collection queries | Successful |
| Product listings and images | Visually verified |
| Product detail pages | Visually verified |
| Mailpit health | Healthy |

The automated API and UI test suites have also been executed successfully, and TypeScript type checking has passed.

## Known Observations and Limitations

- Paper reported that no `storefront-*` content models were found for the default channel and used its built-in code defaults. This did not prevent the storefront or product catalog from functioning.
- Windows Smart App Control blocks the Playwright-managed Chromium executable locally. Microsoft Edge is used for local UI execution without disabling Windows security protections.
- GitHub Actions currently validates Chromium, Firefox, and WebKit on Ubuntu only. This does not establish native macOS Safari or Windows browser compatibility.
- Automated PostgreSQL testing and database data validation are not implemented yet.
- Expanded cart, checkout, customer, and order scenarios remain planned.
- Python utilities and AI-assisted QA workflows remain planned.

## Current Status

The local Saleor application environment is established and manually verified. The GitHub Actions CI pipeline has completed a successful run for the previous test suite.

The current local QA automation framework includes:

- 41 automated API tests.
- Seven unique storefront UI test cases.
- Cart addition and quantity update coverage.
- Local Microsoft Edge UI execution.
- TypeScript type checking.
- GitHub Actions CI with Saleor initialization, database seeding, and Playwright artifact upload.

The latest successful CI run predates the four additional UI scenarios. The next CI run is expected to execute 41 API tests and 21 UI tests across Chromium, Firefox, and WebKit: 62 executions representing 48 unique test cases.

### Remaining Milestones

- Product variant and attribute testing.
- Checkout workflow automation.
- Expanded customer and order API coverage.
- PostgreSQL database testing and data validation.
- Windows Edge CI and native macOS Safari validation.
- Python utilities and supporting scripts.
- Integrated API, UI, and database end-to-end testing.
- AI-assisted test design and QA workflows.
## Related Documentation

- [Engineering Decisions, Observations & Lessons Learned](ENGINEERING-DECISIONS.md)
- [Project README](../README.md)
