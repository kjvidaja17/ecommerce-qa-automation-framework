# n8n QA Orchestration

This directory contains the n8n orchestration and supporting services for the Saleor E-commerce QA Automation Framework.

## Architecture

- n8n: GitHub Actions monitoring and workflow orchestration.
- QA Analysis Service: Playwright report analysis.
- QA History Service: Historical QA storage and dashboard.

## Directory Structure

- workflows/
- qa-analysis-service/
- qa-history-service/
- compose.yaml

## Services

| Service | Port | Purpose |
|---|---:|---|
| n8n | 5678 | Workflow orchestration |
| QA Analysis | 8000 | Playwright report analysis |
| QA History | 8001 | Historical storage and dashboard |

## Prerequisites

- Docker Desktop
- GitHub repository access
- Existing E-commerce QA Automation Framework

## Starting the Services

Run from the repository root:

    docker compose -f n8n/compose.yaml up -d --build

## Access

- n8n: http://localhost:5678
- QA Dashboard: http://localhost:8001/dashboard

## Health Check

    Invoke-RestMethod http://localhost:8001/health

## Data Persistence

Docker named volumes preserve n8n configuration and QA execution history.

The SQLite database is stored at /data/qa_history.db.

## Analysis Dependency

The QA Analysis Service imports scripts/analyze_playwright.py from the repository root, mounted read-only at /qa-framework.

Keep this script in its existing location.

## Security

- Do not commit credentials, API tokens, private keys, or .env files.
- Keep local runtime databases and generated reports out of version control.
- The Compose configuration binds web interfaces to localhost.

## Deployment Note

This Compose configuration uses the existing local container and Docker volume names.

Do not start this Compose stack while the original n8n stack is running. Doing so can cause container-name and port conflicts.

When deploying on this machine, coordinate with the existing stack first. Do not remove Docker volumes or recreate containers without confirming which QA history and n8n data they contain.

The original local n8n project remains the active deployment.
