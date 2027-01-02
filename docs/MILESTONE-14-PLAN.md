# Milestone 14 — AI-Powered Workflow Automation

## Objective

Integrate n8n into the Saleor E-Commerce QA Automation Framework to orchestrate GitHub Actions executions, process Playwright reports, analyze QA results, maintain execution history, and support failure intelligence.

## Existing Foundation

- Playwright and TypeScript automation framework.
- GitHub Actions CI pipeline.
- Python Playwright report analysis and failure classification utilities.
- Saleor storefront and GraphQL API test coverage.
- Existing QA framework repository.

## Implemented Architecture

The n8n integration is maintained in the existing repository under `n8n/`.

### Components

| Component | Responsibility |
|---|---|
| GitHub Actions | Executes automated QA tests and publishes artifacts |
| n8n | Scheduled CI polling and workflow orchestration |
| QA Analysis Service | Playwright report processing and Python analysis |
| QA History Service | Persistent SQLite storage and history API |
| Historical Dashboard | QA summaries, trends, and execution history |
| GitHub Integration | Failure issue search and creation |

### Main Workflow

Workflow: `Saleor QA CI Automation & Failure Intelligence`

1. Poll GitHub Actions every five minutes.
2. Retrieve GitHub workflow runs.
3. Retrieve previously processed run history.
4. Merge run information with processed history.
5. Filter incomplete and previously processed runs.
6. Retrieve and extract CI artifacts.
7. Consolidate Playwright reports.
8. Execute Python QA analysis.
9. Build consolidated QA results.
10. Store QA execution history.
11. Route failed CI runs to GitHub issue handling.

**Analysis scope:** The integrated Python analyzer processes the final Playwright JSON report from the cross-browser UI workflow step. It does not currently aggregate every API, database, integration, and UI execution report.

### Historical Dashboard Workflow

Workflow: `Saleor QA Historical Dashboard`

- Retrieve historical QA summary.
- Retrieve daily execution trends.
- Consolidate dashboard data.
- Supply the local historical dashboard.

## Infrastructure and Security

- n8n runs in Docker.
- QA Analysis and QA History run as supporting services.
- n8n configuration and QA history use persistent Docker volumes.
- SQLite history is stored at `/data/qa_history.db`.
- The QA Analysis Service mounts the framework repository read-only.
- Dashboard and n8n interfaces are bound to localhost.
- GitHub credentials are configured in the local n8n instance.
- Workflow exports and supporting service source files are maintained under `n8n/`.
- Credentials, private keys, and local runtime data must not be committed.

## Implementation Stages

### M14.1 — Architecture and Prerequisites

**Status: Completed**

- Established n8n orchestration architecture.
- Integrated orchestration source files into the existing repository.
- Reused the existing Python analysis utility.

### M14.2 — n8n Setup

**Status: Completed**

- Configured Docker services.
- Configured persistent storage.
- Exported the main and historical dashboard workflows.
- Documented the integration.

### M14.3 — Automated QA Workflow

**Status: Verified**

- Five-minute scheduled GitHub Actions polling.
- Processed-run history retrieval.
- Completed-run filtering.
- Duplicate processing prevention.
- Playwright report extraction and consolidation.
- Python QA analysis on a passing execution.
- Consolidated QA result generation.
- QA history storage.

### M14.4 — Notifications and Issue Management

**Status: Configured; runtime validation outstanding**

- Failed CI run filtering.
- GitHub issue search using the workflow run ID.
- Existing issue detection.
- New issue creation when no matching issue exists.

The failure branch has not been runtime-tested with an actual failed CI execution. No intentional CI failure was introduced.

### M14.5 — End-to-End Validation

**Status: Core pipeline verified**

A successful scheduled execution processed GitHub run `52898286096`.

| Metric | Result |
|---|---:|
| Overall status | PASS |
| Total tests | 39 |
| Passed | 39 |
| Failed | 0 |
| Flaky | 0 |
| Skipped | 0 |

A subsequent scheduled execution confirmed that previously processed runs were excluded.

The historical dashboard was also verified:

| Metric | Result |
|---|---:|
| Historical QA runs | 5 |
| Total tests | 429 |
| Passed | 429 |
| Failed | 0 |
| Pass rate | 100% |

These figures represent the recorded historical dashboard snapshot, not a live or current repository-wide test count.

## Completion Criteria

| Criterion | Status |
|---|---|
| n8n infrastructure | Verified |
| Scheduled CI polling | Verified |
| Processed-run history | Verified |
| Duplicate prevention | Verified |
| Playwright report processing | Verified |
| Python QA analysis | Verified on passing execution |
| QA history persistence | Verified |
| Historical dashboard | Verified |
| GitHub failure issue handling | Configured; runtime validation outstanding |
| Repository integration | Completed |

**Milestone assessment:** Core Milestone 14 implementation is functionally complete. The scheduled orchestration pipeline, report analysis, history persistence, and historical dashboard have been verified. Runtime validation of the GitHub failure issue branch remains outstanding.

## Availability and Recovery

- Docker restart policies are configured for supporting services.
- Persistent volumes retain n8n configuration and QA history.
- Workflow exports provide recoverable workflow definitions.
- The original local n8n project remains separate from the repository copy.

## Remaining Work

- Validate GitHub failure issue handling when a suitable failed CI execution is available.
- Continue reviewing repository exclusions and workflow export security.
- Verify repository deployment configuration without disrupting existing local services.

## Explicitly Out of Scope

- Paid AI API usage.
- Public exposure of local n8n services.
- Automatic code merging or application source modification.
- Payment transaction processing.
- Introducing additional orchestration platforms without a demonstrated need.
