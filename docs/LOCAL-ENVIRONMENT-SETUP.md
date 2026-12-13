# Local Application Environment Setup

## Application Under Test

Saleor Platform 3.23 and Saleor Paper storefront.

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

## Environment

- Windows PowerShell 5.1
- Docker Engine 29.7.2
- Docker Compose 5.5.1
- Node.js 24.15.0
- Storefront package manager: pnpm 10.28.1

PostgreSQL runs inside Docker on port 5432 and is exposed locally through 127.0.0.1:5433 to avoid conflicts with the existing Windows PostgreSQL installation.

## Storefront Configuration

The local, Git-ignored `.env` file contains:

- NEXT_PUBLIC_SALEOR_API_URL=http://localhost:8000/graphql/
- NEXT_PUBLIC_DEFAULT_CHANNEL=default-channel
- NEXT_PUBLIC_STOREFRONT_URL=http://localhost:3000

## Database Initialization

Database migrations completed successfully.

The Saleor sample database was populated with products, customers, orders, promotions, vouchers, gift cards, and checkout scenarios.

A local development administrator account was created. Credentials are intentionally excluded from this documentation.

## Startup Commands

Start the Saleor backend:

    cd $HOME\Projects\saleor-platform
    docker compose up -d

Start the Paper storefront in a separate terminal:

    cd $HOME\Projects\saleor-storefront
    pnpm dev

## Setup Verification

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

## Known Observation

Paper reported that no `storefront-*` content models were found for the default channel and used its built-in code defaults. This did not prevent the storefront or product catalog from functioning.

## Current Status

Milestone 1: Local Application Setup — Complete.

The environment has been manually smoke-tested. Automated UI, API, and database QA test suites are the next development milestones.
