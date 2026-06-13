# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Purpose

This is a **policy and governance repository** — it contains no runnable application code. It defines mandatory development standards for all microservice packages in the helthOS ecosystem. Actual services in sibling directories follow these policies.

All rules live under `policies/rules/`. The most critical files:
- `policies/rules/codeQuality/prototype.md` — full axioms, stage progression, all enforcement rules
- `policies/rules/folderStructure/api-structure.md` — backend API-first folder structure
- `policies/rules/folderStructure/package-structure.md` — frontend package-feature first folder structure
- `policies/rules/database/migration.md` — schema change law
- `policies/rules/codeQuality/coupling-strength-spectrum.md` — SOLID, DDD, connascence reference

---

## Non-Negotiable Axioms

These apply to every package, every language, every stage. Violation = immediate PR reject.

| Code | Rule |
|------|------|
| AX-1 | Packages NEVER import each other's source — ever, in any language |
| AX-2 | Packages NEVER share a database, schema, or table |
| AX-3 | Packages NEVER share memory or in-process state |
| AX-4 | Packages communicate ONLY via versioned published contracts |
| AX-5 | API/GraphQL contract written, reviewed, and merged BEFORE any `src/` file |
| AX-6 | `shared/` contains ZERO business logic |
| AX-8 | Every cross-boundary call MUST emit a trace span with full OTEL attrs |
| AX-13 | Every schema change is a numbered migration file — never manual |
| AX-21 | LAZY GENERATION: generate only what is needed, only when needed |
| AX-25 | MIGRATIONS are immutable law — no migration = no schema change, ever |

---

## Backend Package Structure — API-First

Backend packages use the **API-first folder structure** from `api-structure.md`.

**Rule:** No file inside `src/` is written until the contract file is merged.

```
{lang}/{package-name}/
│
├── contracts/                   ← WRITTEN FIRST — before any src/ file
│   ├── openapi/
│   │   ├── v1.yaml              ← client-facing REST or service-to-service sync
│   │   └── changelog.md
│   ├── graphql/                 ← only when GraphQL is chosen
│   │   ├── v1.graphql
│   │   └── changelog.md
│   ├── proto/                   ← only when gRPC is explicitly chosen
│   │   └── v1/
│   ├── asyncapi/                ← only when a real async event exists
│   │   └── v1.yaml
│   └── changelog.md
│
└── src/
    ├── api/                     ← ALL entry points — first layer after contracts
    │   ├── rest/
    │   │   ├── v1/
    │   │   │   ├── router       ← mounts routes, ZERO logic
    │   │   │   └── handlers/    ← one file per resource, calls feature/index only
    │   │   └── v2/              ← only when v2 contract exists
    │   ├── graphql/             ← only when GraphQL is chosen
    │   │   └── v1/
    │   │       ├── schema       ← loads SDL from contracts/
    │   │       ├── resolvers/   ← one file per type
    │   │       └── dataloaders/ ← one per relation, required for every relation
    │   ├── grpc/                ← only when gRPC is chosen
    │   │   └── v1/
    │   │       ├── server
    │   │       └── handlers/
    │   └── events/              ← only when async events exist
    │       ├── consumers/       ← one file per event type
    │       └── publishers/      ← one file per event type
    │
    ├── features/                ← ALL business logic — nowhere else
    │   └── {feature-name}/
    │       ├── index            ← only public surface of this feature
    │       ├── service          ← business logic only — no IO, no HTTP
    │       ├── repository       ← DB access via port interface only
    │       ├── types
    │       └── tests/
    │           ├── unit/
    │           ├── integration/ ← add when real infra available (stage 1+)
    │           └── contract/    ← add when contract is published (stage 2+)
    │
    ├── infra/                   ← stage 1+ only
    │   ├── adapters/
    │   │   └── {vendor}/        ← translation only — zero business logic
    │   ├── clients/             ← generated only, never hand-written
    │   │   └── {upstream}/v1/
    │   └── tracing/
    │       ├── tracer
    │       └── middleware
    │
    └── shared/                  ← package-internal only
        ├── types/
        ├── errors/
        ├── di/
        └── utils/
```

### API-First Workflow (mandatory for every backend feature)

1. Choose ONE contract type: GraphQL SDL (client-facing) | OpenAPI or proto (service-to-service) | AsyncAPI (events)
2. Write the contract with all fields, nullability, error cases, auth, rate-limit hint
3. Open a **contract-only PR** — no implementation code allowed
4. Contract lint + breaking-change check must pass; 1 review minimum; then merge
5. Run `generate.sh` — clients and types are generated, **never hand-written**
6. Implement feature behind the contract
7. Contract tests validate implementation matches contract

---

## Frontend Package Structure — Package-Feature First

Frontend packages use the **package-feature first folder structure** from `package-structure.md`.

The organizing principle: **each major feature area is its own isolated package**. No runtime imports between packages — they communicate only via versioned contracts and generated clients.

```
packages/node/
├── {feature-package-a}/         ← one isolated package per feature area
├── {feature-package-b}/
└── node-shared/                 ← types and pure utils only, zero business logic
    ├── types/                   ← exported via index only
    └── utils/                   ← pure functions, no IO, no side effects
```

Each feature package follows this internal layout:

```
packages/node/{feature-package}/
│
├── contracts/                   ← written FIRST (same rule as backend)
│   ├── openapi/v1.yaml
│   └── changelog.md
│
├── src/
│   ├── api/                     ← entry points (REST handlers, event consumers)
│   │   ├── rest/v1/
│   │   │   ├── router
│   │   │   └── handlers/
│   │   └── events/
│   │       ├── consumers/
│   │       └── publishers/
│   │
│   ├── features/                ← vertical feature slices — ALL logic here
│   │   └── {feature-name}/
│   │       ├── index            ← only public surface
│   │       ├── service          ← logic, no IO
│   │       ├── repository       ← DB access via port interface
│   │       ├── types
│   │       └── tests/
│   │           ├── unit/
│   │           ├── integration/
│   │           └── contract/
│   │
│   ├── infra/                   ← adapters/, clients/ (generated), tracing/
│   └── shared/                  ← package-internal: types/, errors/, di/, utils/
│
├── database/migrations/         ← MANDATORY from day one
│   ├── 0001_init.sql
│   └── 0001_init.rollback.sql
├── tests/unit/ integration/ contract/ e2e/ performance/
├── scripts/run.sh test.sh migrate.sh
├── .env.example
└── .package-meta.yaml           ← name, version, stage: 0|1|2|3
```

**Cross-package communication rules for frontend:**

| Scenario | Resolution |
|----------|-----------|
| Shared type, same language | `node-shared/types/` via index export only |
| Runtime call between packages | Full contract in `shared/contracts/` + generated client in `src/infra/clients/` |
| Pure utility, no IO | `node-shared/utils/` |
| Database | Each package owns its own schema — never shared |
| Event | Schema in `shared/events/` + publish/subscribe via broker only |

---

## Layer Call Rules (enforced by linter — zero exceptions)

```
api/*                    → features/*/index           ✓
api/*                    → features/*/service         ✗  never bypass index
api/*                    → infra/*                    ✗  never
features/*/service       → features/*/repository      ✓
features/*/repository    → infra/adapters/            ✓  via port interface
features/*/service       → infra/adapters/            ✗  use port via DI only
features/*/service       → infra/clients/             ✓  generated client calls
features/A/*             → features/B/service         ✗  go through B/index only
infra/*                  → features/*                 ✗  never
shared/*                 → features/*                 ✗  never
scripts/*                → src/*                      ✗  scripts call HTTP/CLI only
```

---

## Stage-Based Development

Generate only what is needed for the **current stage**. Stage is recorded in `.package-meta.yaml`.

| Stage | Forcing function | What is built |
|-------|-----------------|---------------|
| 0 | Prototype — validating idea | `contracts/`, `src/api/` + `src/features/`, `database/migrations/`, `tests/unit/`, `scripts/run.sh migrate.sh test.sh`, `.env.example`, OTEL root span |
| 1 | Going to production or second contributor | + port interfaces, `src/infra/adapters/`, full `scripts/`, `tests/integration/`, CI pipeline, `deploy/docker/`, full OTEL attrs |
| 2 | Second package needs this package's API | + `shared/contracts/`, `src/infra/clients/` (generated), `tests/contract/`, `tests/e2e/`, CD staging, `apis/` gateway |
| 3 | Production traffic + defined SLOs | + `deploy/kubernetes/`, `deploy/terraform/`, `tests/performance/`, CD production (blue-green/canary) |

Stage promotion requires a PR titled `PROMOTE: {package} stage N→M` — promotion-only, no feature code mixed in. You NEVER skip a stage.

---

## Shared Project Layout (Stage 2+)

```
project/
├── shared/
│   ├── contracts/
│   │   ├── openapi/{service}/v1.yaml + changelog.md
│   │   ├── graphql/{service}/v1.graphql + changelog.md
│   │   ├── proto/{service}/v1/           ← only when gRPC chosen
│   │   ├── asyncapi/{service}/v1.yaml    ← only when async events exist
│   │   └── json-schema/{event}/v1.json
│   ├── events/
│   │   ├── registry.yaml                ← all event names, versions, owners
│   │   └── conventions.md               ← read before adding any event
│   ├── errors/codes.yaml                ← canonical error codes
│   ├── tracing/conventions.md           ← span naming rules (stage 2+)
│   └── ports/                           ← all infra port interfaces
│       └── database.interface cache.interface queue.interface ...
│
├── packages/
│   ├── python/ rust/ go/ node/ java/
│   └── apis/                            ← gateway only, zero domain logic (stage 2+)
│
├── infra/otel/ broker/ registry/ database/ platform/
├── .contract-lock                       ← pinned contract versions (stage 2+)
├── .port-registry                       ← adapter implementations (stage 1+)
└── coupling-map.md                      ← must be EMPTY on main
```

---

## Database Migration Law

- **Zero manual DB changes** — every schema change is a numbered file: `{NNNN}_{description}.sql` + `{NNNN}_{description}.rollback.sql`
- Migration files are **immutable once merged to main** — editing a merged migration = immediate PR reject + incident
- Every migration must have a mandatory header block (`-- migration:`, `-- depends_on:`, `-- lock_risk:`, `-- rows_affected:`, etc.) and be wrapped in `BEGIN;` / `COMMIT;`
- `schema.lock` is pinned in git; CI tests both forward apply and rollback on every PR
- Destructive changes (column drop, rename) require **3–5 separate PRs** minimum — never in one

---

## Coupling Rules

Coupling violations block merge. `coupling-map.md` must be empty on `main`.

| Level | Example | Priority |
|-------|---------|----------|
| CoI — Identity (highest) | Shared DB, cross-package source imports | P0 — fix before anything else |
| CoV — Value | Hardcoded strings duplicated across packages | Same sprint |
| CoA — Action | Direct endpoint call bypassing generated client | Next PR |
| CoE — Execution | Shared boot order dependency | Before scaling |
| CoM — Message (lowest) | Shared event schema — acceptable ONLY if versioned in `shared/` | — |

---

## Code Quality Rules

- **Function parameters:** max 5, preferred ≤ 3; group into objects beyond that
- **SRP:** one file = one responsibility axis (controller, service, domain, persistence, integration, factory, state, or types) — never mix axes
- **DRY:** logic duplicated >2 times requires immediate extraction
- **Tracing:** OTEL initialized BEFORE any other startup code; root span on every inbound request; W3C `traceparent` propagated on every outbound call; every error recorded on span; no PII in span attributes
- **Code minimizer:** write the least code that fully works; touch only what needs to change

---

## Contract Selection

| Use case | Contract type |
|----------|--------------|
| Client-facing query or mutation | GraphQL SDL |
| Service-to-service synchronous | OpenAPI YAML or proto (pick one) |
| Async / event-driven | AsyncAPI + JSON Schema |
| Internal only, no cross-package boundary | Local `feature/types` only — nothing in `shared/` |

Once a version is published it is **immutable**. Breaking change → new version file. Old version runs in parallel until its sunset date (minimum 6 months from deprecation notice).

---

## Multi-Language Tooling

| Language | Lint | Types | Test | Migration | Contract gen |
|----------|------|-------|------|-----------|--------------|
| Node/TS | eslint + prettier | tsc --strict | vitest/jest | db-migrate (raw SQL) | openapi-typescript-codegen / graphql-codegen |
| Python | ruff --select ALL | mypy --strict | pytest + pytest-cov | alembic | openapi-python-client / ariadne-codegen |
| Go | golangci-lint strict | go vet + staticcheck | go test | golang-migrate | oapi-codegen / gqlgen |
| Rust | clippy --deny warnings | no unsafe | cargo test + tarpaulin | sqlx migrate | openapi-generator / cynic |
| Java | checkstyle + pmd + spotbugs | no raw types | junit5 + jacoco | flyway | openapi-generator-maven-plugin |

All: `coverage ≥ 80%`, zero lint warnings, zero type errors, zero known high/critical CVEs.
