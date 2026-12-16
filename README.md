# E-Commerce QA Automation Framework

An independent QA automation portfolio project using Saleor Platform and Saleor Paper as applications under test.

## Project Objectives

- Develop reusable API and UI automation.
- Validate GraphQL behavior and e-commerce workflows.
- Apply positive, negative, boundary, and integration testing.
- Expand into database testing, CI/CD, and AI-assisted QA.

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
| Additional UI Browser Engines | Chromium, Firefox, WebKit (configured) |

## Implemented Test Coverage

### API Automation — 41 Tests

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

### Storefront UI Automation — 3 Unique Test Cases

The same three UI scenarios are configured to execute across four browser projects.

- UI-001: Homepage loading.
- UI-002: Featured product visibility.
- UI-003: Product detail navigation.

Test file: `tests/ui/storefront.spec.ts`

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

| Browser Project | Configuration | Execution Status |
|---|---|---|
| Microsoft Edge (`ui`) | Configured | Locally executed; 3/3 tests passed |
| Playwright Chromium (`ui-chromium`) | Configured | Execution pending |
| Firefox (`ui-firefox`) | Configured | Execution pending |
| WebKit (`ui-webkit`) | Configured | Execution pending |

Windows Smart App Control blocks the Playwright-managed Chromium executable on the current local machine. Microsoft Edge is therefore used for local UI execution.

The additional browser projects have been registered and their test discovery verified. Their browser binaries have not yet been installed and validated.

WebKit provides Safari-engine compatibility coverage, but running WebKit on Linux does not establish compatibility with the branded Safari browser on macOS.

## Project Status

### Implemented

- Local Saleor application environment.
- Reusable GraphQL API request helper.
- 41 automated API tests.
- Three unique automated storefront UI test cases.
- Separate API and UI Playwright projects.
- Four configured UI browser projects: Microsoft Edge, Chromium, Firefox, and WebKit.
- Locally verified Microsoft Edge UI automation.
- TypeScript validation.

### Planned Development

- Expanded storefront UI automation.
- Cross-browser execution in GitHub Actions.
- Windows Edge CI compatibility testing.
- macOS Safari compatibility validation.
- Product variant and attribute testing.
- Cart and checkout workflow testing.
- Customer and order API coverage.
- Automated PostgreSQL database testing and data validation.
- Python utilities and supporting test scripts.
- GitHub Actions CI/CD integration.
- Integrated API, UI, and database end-to-end testing.
- AI-assisted test design, analysis, and QA workflows.

## Disclaimer

This is an independent QA automation portfolio project using open-source software. Saleor Platform and Saleor Paper are used as applications under test.
