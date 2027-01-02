# E-Commerce QA Automation Framework

[![Saleor QA CI](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml/badge.svg)](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml)

An end-to-end QA automation framework for the Saleor e-commerce platform, combining automated testing, CI/CD, test analysis, workflow orchestration, and historical reporting.

## System Architecture

```mermaid
flowchart TB
    subgraph APP["Saleor E-Commerce Platform"]
        SF["Next.js Storefront"]
        API["Saleor GraphQL API"]
        DB[("PostgreSQL")]
        CACHE[("Valkey")]
        SF --> API
        API --> DB
        API --> CACHE
    end

    subgraph TEST["QA Automation Framework"]
        PW["Playwright + TypeScript"]
        SUITES["API | UI | Integration | Database"]
        PW --> SUITES
    end

    subgraph CI["GitHub Actions CI/CD"]
        GH["Automated CI Pipeline"]
        REPORT["Playwright Reports & Artifacts"]
        GH --> PW
        PW --> REPORT
    end

    subgraph INTEL["QA Analysis & Orchestration"]
        N8N["n8n Scheduled Workflow"]
        PY["Python QA Analysis Service"]
        HIST["QA History Service"]
        SQLITE[("SQLite")]
        DASH["Historical QA Dashboard"]
        ISSUE["GitHub Failure Issue Management"]

        N8N --> PY
        N8N --> HIST
        HIST --> SQLITE
        SQLITE --> DASH
        N8N --> ISSUE
    end

    SUITES --> SF
    SUITES --> API
    SUITES --> DB
    REPORT --> N8N
```

The n8n workflow retrieves GitHub Actions artifacts and processes the reports; it does not receive them directly from the test runner.

## Technology Stack

- Playwright and TypeScript
- Saleor GraphQL and PostgreSQL
- Python
- GitHub Actions
- n8n
- SQLite
- Docker and Docker Compose

## Test Coverage

| Suite | Coverage |
|---|---:|
| API | 50 tests |
| UI | 13 unique scenarios |
| Integration | 1 test |
| Database | 2 tests |

UI scenarios run across the default UI, Chromium, Firefox, and WebKit projects. The framework also includes reusable API and database clients, centralized configuration, and Playwright reporting.

Coverage includes product queries, search, filtering, pagination, checkout validation, cart operations, variant selection, API/UI integration, and database validation.

Payment gateway initialization is covered; payment transaction processing and order completion are not implemented.

## QA Automation Pipeline

1. Playwright executes API, UI, integration, and database tests.
2. GitHub Actions runs automated regression workflows and publishes test artifacts.
3. Python utilities process Playwright reports and classify failures.
4. n8n monitors completed CI runs, retrieves artifacts, and coordinates QA analysis.
5. SQLite stores processed QA execution history.
6. The dashboard presents historical results and trends.

**Analysis scope:** The integrated n8n Python analysis service processes the final Playwright JSON report from the cross-browser UI workflow step. It does not currently aggregate reports from every API, database, integration, and UI execution.

n8n also includes GitHub failure issue detection and creation. This branch is configured but has not been runtime-verified with an actual failed CI execution.

## QA Workflow

```text
Saleor
  |
Playwright
  |
GitHub Actions
  |
Test Artifacts
  |
n8n ---- GitHub Issue Integration
  |
Python QA Analysis
  |
QA History Service
  |
SQLite
  |
Historical Dashboard
```

## Verified Results

- Playwright test suites and multi-browser execution implemented.
- GitHub Actions CI execution verified.
- Python report analysis and deterministic failure classification implemented and tested.
- Scheduled n8n polling and duplicate-run prevention verified.
- QA result consolidation and history storage verified.
- Historical dashboard generation and display verified.
- Recorded CI execution: 39 passing tests.
- Historical dashboard snapshot: 5 runs, 429 tests, 100% pass rate.

The dashboard figures represent a recorded historical snapshot, not a live repository-wide test count.

GitHub failure issue creation is configured but not runtime-verified. The optional AI-assisted failure explanation prototype uses mocked tests; live API integration has not been verified and is disabled by default.

## Repository Structure

```text
.github/workflows/   CI workflows
docs/                Engineering documentation
n8n/                 Workflows and supporting services
scripts/             Python analysis
src/api/             GraphQL client
src/db/              Database client
tests/api/           API tests
tests/ui/            UI tests
tests/integration/   Integration tests
tests/db/            Database tests
tests/python/        Python tests
```

## Getting Started

Prerequisites: Node.js, pnpm, Docker, and a running Saleor environment.

```bash
pnpm install --frozen-lockfile
pnpm run test:connected
pnpm run test:python
pnpm run typecheck
```

Other commands: `test:api`, `test:ui`, `test:ui:all`, `test:db`, and `report`.

## Documentation

- [Local Environment Setup](docs/LOCAL-ENVIRONMENT-SETUP.md)
- [Engineering Decisions](docs/ENGINEERING-DECISIONS.md)
- [Milestone 14 Implementation](docs/MILESTONE-14-PLAN.md)
- [n8n Workflow Orchestration](n8n/README.md)
- [n8n Deployment Reference](n8n/README.md)

## Project

An independent QA engineering portfolio project using Saleor as the application under test. Not affiliated with or endorsed by Saleor.
