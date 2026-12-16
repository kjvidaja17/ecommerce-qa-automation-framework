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
- tests/api/shop.spec.ts
- tests/api/products.spec.ts
- tests/api/graphql-validation.spec.ts

### Storefront UI Automation — 3 Tests

- UI-001: Homepage loading.
- UI-002: Featured product visibility.
- UI-003: Product detail navigation.

Test file: tests/ui/storefront.spec.ts

## Project Structure

- docs/: Local environment documentation.
- src/api/: Reusable GraphQL client.
- tests/api/: API automation.
- tests/ui/: Storefront UI automation.

## Local Environment Setup

### Prerequisites

- Node.js 24.x
- pnpm 11.x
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

```powershell
pnpm install --frozen-lockfile
```

### Run API Tests

```powershell
pnpm test:api
```

### Run UI Tests

```powershell
pnpm test:ui
```

### Run TypeScript Validation

```powershell
pnpm typecheck
```

### View Playwright Report

```powershell
pnpm report
```

## Playwright Configuration

The framework uses separate Playwright projects:

| Project | Test Location | Browser | Base URL |
|---|---|---|---|
| API | `tests/api/` | No browser | `localhost:8000` |
| UI | `tests/ui/` | Microsoft Edge | `localhost:3000` |

The two test suites can be executed independently.

Local UI automation uses the installed Microsoft Edge browser through the Playwright `msedge` channel.

## Project Status

### Implemented

- Local Saleor application environment.
- Reusable GraphQL API request helper.
- 41 automated API tests.
- Separate API and UI Playwright projects.
- Microsoft Edge browser automation.
- 3 automated storefront UI tests.
- TypeScript validation.

### Planned Development

- Expanded storefront UI automation.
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
