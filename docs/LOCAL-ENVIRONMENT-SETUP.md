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
- Docker Engine 29.7.2
- Docker Compose 5.5.1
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

## Current Automated Test Coverage

### API

The API suite currently contains 41 tests covering:

- Shop queries
- Product queries and product details
- Product pagination and cursor boundaries
- Product search, filtering, and sorting
- GraphQL validation and invalid request scenarios

### UI

The UI suite currently contains 3 unique test cases, configured to run in all four UI browser projects (12 test executions when all four projects are selected):

- Storefront homepage loading
- Featured product display
- Navigation from a featured product to its product details

### Browser Support

The Playwright configuration currently defines these UI projects:

| Project | Browser / Engine | Intended Execution |
|---|---|---|
| `ui` | Chromium through installed Microsoft Edge (`msedge`) | Local Windows testing |
| `ui-chromium` | Playwright-managed Chromium | Additional browser-engine testing |
| `ui-firefox` | Firefox | Additional browser-engine testing |
| `ui-webkit` | WebKit | Safari-engine compatibility testing |

The existing `pnpm test:ui` command continues to run the Edge project.

On this Windows environment, Smart App Control blocks the Playwright-managed Chromium executable. Edge is therefore used for local UI execution.

The Chromium, Firefox, and WebKit projects are configured, but their browser binaries have not yet been installed and validated in this environment. They are intended for execution in Linux-based CI.

WebKit on Linux provides browser-engine coverage; it does not establish compatibility with the branded Safari browser on macOS. Additional Windows and macOS CI coverage has not yet been implemented.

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
- Local UI automation uses Microsoft Edge because Smart App Control blocks the Playwright-managed Chromium executable on this machine. Disabling Windows security protections is not required for the current setup.
- Automated PostgreSQL database testing, Firefox and WebKit coverage, and cross-operating-system CI execution are not implemented yet.

## Current Status

The local Saleor application environment is established and manually verified.

The QA automation framework currently includes:

- 41 API tests
- 3 UI tests
- TypeScript type checking
- Separate Playwright API and UI projects

Further milestones include expanded UI coverage, cross-browser execution in CI, additional operating-system validation, CI integration, PostgreSQL testing, additional API and end-to-end scenarios, and AI-assisted QA workflows.
