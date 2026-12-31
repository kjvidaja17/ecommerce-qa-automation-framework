# E-Commerce QA Automation Framework

[![Saleor QA CI](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml/badge.svg)](https://github.com/kjvidaja17/ecommerce-qa-automation-framework/actions/workflows/saleor-qa.yml)

An end-to-end QA engineering project built around the Saleor e-commerce platform. It demonstrates the design and implementation of a connected quality engineering solution covering test automation, API and database validation, CI/CD, automated test analysis, workflow orchestration, and historical reporting.

## Project Overview

The framework tests a locally deployed Saleor e-commerce environment using Playwright and TypeScript. GitHub Actions automates regression execution, Python analyzes test results, and n8n coordinates post-execution processing and historical reporting.

The project brings together application testing, test infrastructure, automation services, and QA intelligence in one integrated repository.

## Technology Stack

| Area | Technologies |
|---|---|
| Application | Saleor Platform, Saleor Paper, Next.js |
| Automation | Playwright, TypeScript |
| API | GraphQL |
| Database | PostgreSQL |
| Analysis | Python |
| CI/CD | GitHub Actions |
| Orchestration | n8n |
| History and reporting | SQLite, HTML, JavaScript |
| Infrastructure | Docker, Docker Compose, pnpm |

## Test Automation

The Playwright framework separates testing into API, UI, integration, and database projects.

| Test Suite | Coverage |
|---|---:|
| GraphQL API | 50 tests |
| Storefront UI | 13 scenarios |
| Integration | 1 test |
| Database | 2 tests |

**API testing**
- Product, shop, and collection queries.
- GraphQL validation and negative scenarios.
- Search, filtering, sorting, and pagination.
- Checkout creation, retrieval, updates, and validation.

**UI testing**
- Storefront navigation and product details.
- Cart operations and quantity management.
- Product variant selection.
- Guest checkout validation.
- Chromium, Firefox, and WebKit execution.

**Integration and database testing**
- Storefront and API interaction.
- Product variant selection through API data.
- PostgreSQL connectivity and data validation.

The framework also includes reusable API and database clients, centralized Playwright configuration, and failure diagnostics through reports, screenshots, and traces.

## CI/CD Automation

GitHub Actions automates regression testing on pushes, pull requests, and manual dispatch.

The pipeline provisions the required test environment, executes the configured test suites, and publishes Playwright reports and diagnostic artifacts.

Cross-browser CI execution covers Chromium, Firefox, and WebKit. Microsoft Edge is used for local testing.

## Python QA Analysis

Custom Python tools extend Playwright reporting beyond standard test results.

Capabilities include:
- JSON report processing and result consolidation.
- Passed, failed, skipped, and flaky test summaries.
- Rule-based failure classification.
- Markdown report generation.
- Optional AI-assisted failure explanations.

The analysis tools include automated Python unit tests. The AI explanation feature is a prototype; live API execution has not been verified.

## n8n Workflow Orchestration

n8n coordinates the post-CI QA process through two workflows:

**Saleor QA CI Automation & Failure Intelligence**
- Scheduled GitHub Actions monitoring.
- Processed-run history and duplicate prevention.
- Artifact retrieval and Playwright report extraction.
- Python analysis and consolidated QA results.
- Persistent QA history storage.
- GitHub failure issue detection and conditional creation.

**Saleor QA Historical Dashboard**
- Retrieves historical QA summaries and daily trends.
- Consolidates reporting data for dashboard presentation.

### Supporting Services

| Component | Responsibility |
|---|---|
| QA Analysis Service | Exposes Python report analysis through HTTP |
| QA History Service | Stores and serves QA execution data |
| SQLite | Persistent execution history |
| Dashboard | Historical QA visualization |

The services run through Docker Compose. The analysis service mounts the framework read-only, while the history service uses persistent Docker storage.

**Local dashboard:** http://localhost:8001/dashboard

## Verified Results

- Playwright automation and GitHub Actions CI execution implemented and verified.
- Python report processing and failure classification implemented and tested.
- Scheduled n8n polling and duplicate-run prevention verified.
- CI artifact processing and QA result consolidation verified.
- SQLite history storage and dashboard reporting verified.
- A scheduled CI processing run successfully analyzed 39 passing tests.
- A historical dashboard snapshot recorded 5 QA runs, 429 tests, and a 100% pass rate.

**Known validation limitations:** GitHub failure issue creation is configured but has not been runtime-tested. Live AI-assisted failure explanation has not been verified. These are distinguished from completed and verified functionality.

## Engineering Skills Demonstrated

- Test strategy and automation framework development.
- GraphQL API and database testing.
- UI and cross-browser automation.
- TypeScript and Python development.
- CI/CD pipeline implementation.
- Test reporting and failure analysis.
- Workflow orchestration and service integration.
- Docker-based service deployment.
- Persistent QA data and dashboard development.
- Technical documentation and engineering decisions.

## Repository Structure

```text
.github/workflows/   GitHub Actions pipelines
docs/                Engineering documentation
n8n/                 Workflows and supporting services
scripts/             Python analysis tools
src/api/             GraphQL client
src/db/              Database client
tests/api/           API automation
tests/ui/            Storefront automation
tests/integration/   Integration testing
tests/db/            Database testing
tests/python/        Python unit tests
```

## Getting Started

**Prerequisites:** Node.js, pnpm, Docker, and a running Saleor environment.

```powershell
pnpm install --frozen-lockfile
pnpm run test:connected
pnpm run test:python
pnpm run typecheck
```

Additional commands: `test:api`, `test:ui`, `test:ui:all`, `test:db`, `analyze:report`, and `report`.

## Documentation

- [Local Environment Setup](docs/LOCAL-ENVIRONMENT-SETUP.md)
- [Engineering Decisions](docs/ENGINEERING-DECISIONS.md)
- [Milestone 14 Implementation](docs/MILESTONE-14-PLAN.md)
- [n8n Workflow Orchestration](docs/N8N-WORKFLOW-ORCHESTRATION.md)
- [n8n Deployment Reference](n8n/README.md)

---

**Project:** Independent QA engineering portfolio project using Saleor as the application under test. Not affiliated with or endorsed by Saleor.
