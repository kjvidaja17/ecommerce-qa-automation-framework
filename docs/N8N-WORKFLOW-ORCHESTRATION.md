# n8n Workflow Orchestration

The Saleor E-commerce QA Automation Framework includes an n8n-based orchestration layer.

## Components

- n8n: Scheduled GitHub Actions polling and workflow orchestration.
- QA Analysis Service: Playwright report consolidation and Python analysis.
- QA History Service: Persistent SQLite storage of QA executions.
- Historical Dashboard: QA summaries, trends, and recent execution history.
- GitHub Integration: Failure issue search and creation.

## Verified Capabilities

- Five-minute scheduled GitHub Actions polling.
- Processed-run history retrieval and duplicate prevention.
- Playwright report processing.
- Python QA analysis on successful CI executions.
- Consolidated QA result generation.
- Persistent QA history storage.
- Historical dashboard and daily trends.

## Outstanding Validation

The GitHub failure issue branch is configured but has not been runtime-tested with a failed CI execution. No intentional CI failure was introduced for testing.

## Local Dashboard

http://localhost:8001/dashboard

## Implementation Files

See the [n8n README](../n8n/README.md) for service configuration and workflow deployment details.
