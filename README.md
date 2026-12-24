# E-Commerce QA Automation Framework

[![Saleor QA CI](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml/badge.svg)](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml)

An independent QA automation portfolio project using Saleor Platform and Saleor Paper as applications under test.

## Project Objectives

- Develop reusable API and UI automation.
- Validate GraphQL behavior and e-commerce workflows.
- Apply positive, negative, boundary, and integration testing.
- Expand into database testing, integrated API/UI/database workflows, and AI-assisted QA.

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

### Storefront UI Automation â€” 12 Unique Test Cases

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

Test file: `tests/ui/storefront.spec.ts`

Coverage includes storefront navigation, catalog discovery, product details, cart lifecycle interactions, guest checkout email validation, and product variant selection.

## Project Structure

- `docs/`: Local environment documentation.
- `src/api/`: Reusable GraphQL client.
- `tests/api/`: API automation.
- `tests/ui/`: Storefront UI automation.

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

The framework uses five separate Playwright projects:

| Project | Test Location | Browser / Engine | Base URL |
|---|---|---|---|
| `api` | `tests/api/` | No browser | `localhost:8000` |
| `ui` | `tests/ui/` | Microsoft Edge | `localhost:3000` |
| `ui-chromium` | `tests/ui/` | Playwright Chromium | `localhost:3000` |
| `ui-firefox` | `tests/ui/` | Firefox | `localhost:3000` |
| `ui-webkit` | `tests/ui/` | WebKit | `localhost:3000` |

The API and UI suites can be executed independently.

The existing `pnpm test:ui` command uses the locally installed Microsoft Edge browser through Playwright's `msedge` channel.

### Browser Execution Status

| Browser Project | Configuration | Verified Execution |
|---|---|---|
| Microsoft Edge (`ui`) | Configured | Local Windows execution; 7/7 tests passed |
| Playwright Chromium (`ui-chromium`) | Configured | Local Windows execution; 7/7 passed; CI Ubuntu; 7/7 passed |
| Firefox (`ui-firefox`) | Configured | GitHub Actions on Ubuntu; 7/7 passed |
| WebKit (`ui-webkit`) | Configured | GitHub Actions on Ubuntu; 7/7 passed |

CI run `50828211614` passed all seven UI scenarios across Chromium, Firefox, and WebKit (21/21 executions). API tests and TypeScript typecheck also passed. Local Firefox and WebKit execution are not claimed as verified on this Windows environment.

Microsoft Edge remains the local Windows browser through Playwright's `msedge` channel. Windows Smart App Control blocks the Playwright-managed Chromium executable on this machine, so Edge is used for local UI testing.

WebKit on Linux provides browser-engine coverage. It does not establish compatibility with the branded Safari browser on macOS. Windows CI and native macOS Safari validation remain future work.
## Continuous Integration

GitHub Actions runs the Saleor QA workflow defined in `.github/workflows/saleor-qa.yml`.

The workflow runs on:

- Pushes to `main`.
- Pull requests targeting `main`.
- Manual workflow dispatch.

The Ubuntu CI job checks out pinned Saleor Platform and Saleor Paper revisions, installs each project's dependencies using its declared pnpm version, initializes PostgreSQL and Saleor, starts the storefront, and runs the regression suite.

### Verified CI Coverage

| Validation | Result |
|---|---:|
| API test executions | 41 passed |
| Chromium UI executions | 3 passed |
| Firefox UI executions | 3 passed |
| WebKit UI executions | 3 passed |
| Total test executions | **50 passed** |
| TypeScript typecheck | Passed |

The three UI scenarios are executed in each of the three CI browser engines, giving nine UI executions. Together with 41 API tests, this produces 50 test executions per successful CI run. These represent 44 unique test cases: 41 API tests and 3 UI scenarios.

The first fully successful pipeline completed on December 16, 2026: [View GitHub Actions run](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/49810079926). The latest successful verification, including the product price-range assertion and UI worker configuration, is [CI run 49821016915](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/runs/49821016915).

Playwright HTML reports and test results are uploaded as GitHub Actions artifacts and retained for 14 days.

The CI workflow validates Chromium, Firefox, and WebKit on Ubuntu. It does not currently run Microsoft Edge on Windows or native Safari on macOS.

## Project Status

### Implemented

- Local Saleor application environment.
- Reusable GraphQL API request helper.
- 41 automated API tests.
- Eleven unique automated storefront UI test cases.
- Product homepage, collection, listing, and detail page validation.
- Cart addition, quantity increase/decrease, line price calculation, and item removal workflows.
- Guest checkout required-email and invalid-email validation.
- Separate API and UI Playwright projects.
- Four configured UI browser projects: Microsoft Edge, Chromium, Firefox, and WebKit.
- Locally verified Microsoft Edge UI automation.
- Locally verified Chromium, Firefox, and WebKit execution for all seven UI scenarios (21/21 executions).
- GitHub Actions CI workflow with pinned Saleor revisions.
- Automated database migration and Saleor test-data initialization in CI.
- TypeScript validation.
- Playwright report and test-result artifact upload.

### Planned Development

- Product variant and attribute testing.
- End-to-end checkout progression and order completion automation.
- Customer and order API coverage.
- Automated PostgreSQL database testing and data validation.
- Python utilities and supporting test scripts.
- Integrated API, UI, and database end-to-end testing.
- Windows Edge CI compatibility testing.
- Native macOS Safari compatibility validation.
- AI-assisted test design, analysis, and QA workflows.
## Engineering Documentation

- [Local Environment Setup](docs/LOCAL-ENVIRONMENT-SETUP.md) â€” application setup, configuration, and test execution.
- [Engineering Decisions, Observations & Lessons Learned](docs/ENGINEERING-DECISIONS.md) â€” project history, technical decisions, troubleshooting, and lessons learned.

## Disclaimer

This is an independent QA automation portfolio project using open-source software. Saleor Platform and Saleor Paper are used as applications under test.
