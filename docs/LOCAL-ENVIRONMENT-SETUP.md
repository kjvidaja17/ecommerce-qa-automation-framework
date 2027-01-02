# Local Environment Setup

## Application Under Test

The framework tests a locally deployed Saleor e-commerce environment.

| Component | Technology |
|---|---|
| Backend | Saleor Platform 3.23 |
| Storefront | Saleor Paper / Next.js |
| API | Saleor GraphQL |
| Database | PostgreSQL 15 |
| Cache | Valkey 8.1 |

## Local Environment

| Component | Address |
|---|---|
| GraphQL API | http://localhost:8000/graphql/ |
| Saleor Dashboard | http://localhost:9000 |
| Storefront | http://localhost:3000 |
| PostgreSQL | localhost:5433 |
| Valkey | localhost:6379 |
| Mailpit | http://localhost:8025 |
| Jaeger | http://localhost:16686 |

### Development Environment

- Operating System: Windows 11
- Shell: Windows PowerShell 5.1
- Docker Engine: 29.10.1
- Docker Compose: 5.8.1
- Node.js: 24.15.0
- QA Framework: pnpm 11.29.1
- Saleor Storefront: pnpm 10.28.1
- Local UI Browser: Microsoft Edge

The QA framework uses Playwright with TypeScript. Its default local UI project uses Microsoft Edge. CI executes Chromium, Firefox, and WebKit.

PostgreSQL runs in Docker and is exposed locally through port 5433 to avoid conflicts with an existing Windows PostgreSQL installation.

## Environment Configuration

The Saleor storefront uses a local, Git-ignored `.env` file containing its API and storefront configuration.

The QA framework supports these optional environment variable overrides:

| Variable | Default |
|---|---|
| `SALEOR_API_URL` | `http://localhost:8000` |
| `SALEOR_STOREFRONT_URL` | `http://localhost:3000` |

Credentials and local environment secrets are intentionally excluded from the repository.

## Starting the Application

Start the Saleor backend:

```powershell
Set-Location "$HOME\Projects\saleor-platform"
docker compose up -d
```

Start the Saleor Paper storefront in a separate terminal:

```powershell
Set-Location "$HOME\Projects\saleor-storefront"
pnpm dev
```

Verify that the API and storefront are accessible before running the corresponding tests.

## QA Framework Installation

From the QA automation repository:

```powershell
Set-Location "$HOME\Projects\ecommerce-qa-automation-framework"
pnpm install --frozen-lockfile
```

The project uses the package manager version declared in `package.json`.

## Running Automated Tests

### API Tests

```powershell
pnpm test:api
```

### UI Tests

Run the default local UI project:

```powershell
pnpm test:ui
```

Run individual browser projects:

```powershell
pnpm test:ui:chromium
pnpm test:ui:firefox
pnpm test:ui:webkit
```

Run all configured UI projects:

```powershell
pnpm test:ui:all
```

The additional browser projects require their corresponding Playwright browser binaries.

### Integration Tests

```powershell
pnpm test:integration
```

### Database Tests

```powershell
pnpm test:db
```

### Python QA Analysis Tests

```powershell
pnpm test:python
```

### TypeScript Validation

```powershell
pnpm typecheck
```

### Connected Test Suites

Run the connected API, Chromium UI, integration, and database projects:

```powershell
pnpm test:connected
```

## Test Coverage

The implemented automation framework includes:

| Test Suite | Coverage |
|---|---:|
| GraphQL API | 50 tests |
| Storefront UI | 13 unique scenarios |
| Integration | 1 test |
| Database | 2 tests |

UI scenarios run across four configured projects: default local UI, Chromium, Firefox, and WebKit.

### API Coverage

- Product, shop, and collection queries.
- GraphQL validation and negative scenarios.
- Search, filtering, sorting, and pagination.
- Checkout creation, retrieval, updates, and validation.
- Product and checkout variant scenarios.

### UI Coverage

- Storefront navigation and product details.
- Cart operations and quantity management.
- Product variant selection.
- Guest checkout validation.

### Integration and Database Coverage

- Storefront product variant selection using API data.
- PostgreSQL connectivity.
- Product data consistency between the API and database.

## Playwright Reports and Diagnostics

The framework generates HTML and JSON test reports.

View the latest HTML report:

```powershell
pnpm report
```

Failure diagnostics include:

- Screenshots captured on test failure.
- Playwright traces retained on failure.
- Test results and execution reports.

Test results are written to `test-results`, while HTML reports are generated in `playwright-report`.

## Python QA Analysis

Python utilities provide additional analysis of Playwright reports.

Implemented capabilities include:

- JSON report processing.
- Test result summaries.
- Failure detail extraction.
- Rule-based failure classification.
- Markdown report generation.
- Optional AI-assisted failure explanations.

Python unit tests cover the analysis and failure-classification components.

The AI-assisted explanation feature is a prototype. Live API execution has not been verified.

## GitHub Actions CI/CD

The workflow is defined in `.github/workflows/saleor-qa.yml`.

It supports:

- Pushes to `main`.
- Pull requests targeting `main`.
- Manual workflow dispatch.

The CI environment uses GitHub-hosted Ubuntu runners and provisions the Saleor application, PostgreSQL, Valkey, and storefront.

The pipeline executes automated validation and publishes Playwright reports and diagnostic artifacts. Artifacts are retained for 14 days.

Cross-browser UI execution covers Chromium, Firefox, and WebKit. Local Microsoft Edge execution is separate from the CI browser matrix.

## n8n QA Orchestration

The repository also includes n8n-based post-CI automation.

Implemented capabilities include:

- Scheduled GitHub Actions monitoring.
- Processed-run tracking and duplicate prevention.
- CI artifact retrieval and report extraction.
- Python-based QA analysis.
- Persistent execution history.
- Historical QA dashboard reporting.
- Conditional GitHub failure issue management.

The orchestration workflows and supporting services are documented separately:

- [n8n Workflow Orchestration](N8N-WORKFLOW-ORCHESTRATION.md)
- [n8n Deployment Reference](../n8n/README.md)

## Known Limitations

- Microsoft Edge is used for local UI execution because Windows Smart App Control blocks the Playwright-managed Chromium executable in the current environment.
- CI browser validation runs on Ubuntu and does not establish native macOS Safari compatibility.
- GitHub failure issue creation is configured but has not been runtime-tested with an actual failed CI run.
- Live AI-assisted failure explanation has not been verified.
- The CI Python analyzer processes the final generated cross-browser UI Playwright JSON report, not an aggregate of every separate CI test suite.

## Related Documentation

- [Project README](../README.md)
- [Engineering Decisions](ENGINEERING-DECISIONS.md)
- [Milestone 14 Implementation](MILESTONE-14-PLAN.md)
- [n8n Workflow Orchestration](N8N-WORKFLOW-ORCHESTRATION.md)
- [n8n Deployment Reference](../n8n/README.md)
