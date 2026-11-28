# NeoWeave AI: Technical overview

This document explains architectural principles without publishing source code, protocols, private ERP payloads, or proprietary implementation detail.

## Why reliable integration is hard

Enterprise systems can disagree, produce partial data, respond with domain errors despite HTTP success, throttle requests, acknowledge writes ambiguously, and deliver updates out of order. A dependable integration platform must distinguish transport success from business correctness.

## Design principles

### Trusted data before publication

Data becomes visible downstream only after it passes the relevant source contract and consistency checks. A partial snapshot never silently replaces the last trusted state.

### Explicit uncertainty

If an external write may or may not have succeeded, the engine preserves the evidence needed to reconcile the outcome and looks the operation up before any retry that could cause duplication.

### Field ownership

Each field has an owning source. A lower-authority source cannot overwrite a field it does not own, and values computed by the platform itself are kept apart from values reported by ERPs.

### Tenant-aware isolation

Source identities, tenant contexts, data publication, and incident handling remain partitioned so that one failure does not contaminate another tenant's trusted state.

### Freshness with evidence

Freshness Guardian prioritizes work using age, workload pressure, and API constraints, and labels the evidence behind every freshness figure. Timely updates are an operational objective, never a reason to bypass integrity safeguards.

### Controlled reliability learning

The Adaptive Reliability Feedback Loop (ARFL) turns observed anomalies into isolated, repeatable test cases and validates proposed treatments offline. The runtime never rewrites or redeploys its own code.

## AI assistance

The mapping assistant profiles a source and drafts a field mapping with its reasoning. A draft is only a proposal: it is previewed on sample records and approved by an independent reviewer before activation. No model runs in the per-record path, and no model holds the authority to write to an ERP.

## Stack

- **Reliability core:** Python 3.11 to 3.13, standard library only.
- **Storage:** SQLite durable store with crash-safe publication.
- **API layer:** FastAPI, Pydantic v2, SQLAlchemy 2, Uvicorn, HTTPX.
- **AI assistance:** provider-agnostic; deterministic stand-in by default, optional external provider off by default.
- **Operator console:** HTML, CSS, vanilla JavaScript.
- **Quality:** pytest regression suite of several hundred tests, including crash-recovery tests in separate processes; GitHub Actions on Ubuntu and Windows with Python 3.11, 3.12 and 3.13 for every change.

## High-level architecture

1. **Enterprise sources** supply records and events through heterogeneous interfaces.
2. **Source boundaries** validate response contracts and classify ambiguous outcomes.
3. **Integration core** protects coherent trusted state, field ownership and publication boundaries.
4. **Freshness Guardian** influences synchronization priorities within available capacity.
5. **ARFL** replays anomaly-derived cases offline to strengthen regression coverage.
6. **Operator visibility** surfaces evidence, incidents, and synchronization state.

## Evidence and scale claims

The functions described here are verified by automated tests on simulated ERP sources, run on Windows and Linux for every change. The engine has not yet been connected to a live ERP. Synthetic benchmarks are not production-scale ERP throughput, and no end-to-end freshness target or record volume is claimed.

## Responsible public disclosure

The public materials intentionally omit provider adapters, internal state machines, SQL schemas, recovery algorithms, AI prompts, credentials, private API contracts, tenant data, and implementation details. Those remain in a separate private development repository.
