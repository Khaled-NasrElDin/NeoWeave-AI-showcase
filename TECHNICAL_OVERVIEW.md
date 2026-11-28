# NeoWeave AI: Technical overview

This document explains architectural principles without publishing source code, protocols, private ERP payloads, or proprietary implementation detail.

## Why reliable integration is hard

Enterprise systems can disagree, produce partial data, respond with domain errors despite HTTP success, throttle requests, acknowledge writes ambiguously, and deliver updates out of order. Every customer's ERP is also customized differently. A dependable integration platform must distinguish transport success from business correctness, and must learn each ERP's real behavior instead of assuming it.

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

## From "works on my simulator" to "any ERP"

Connecting many ERPs does not scale by hand-writing one connector after another. NeoWeave's direction is:

1. **A connector contract.** Each connector declares what its ERP can really do: how it reports changes, whether a document can be read consistently in one call, whether updates can be conditional, whether the outcome of a write can be looked up, and its request limits. Anything not declared is treated as unsupported. The engine adapts its guarantees to the declared capabilities.
2. **Protocol adapters rather than ERP adapters.** One adapter per protocol family (OData, REST, JSON-RPC, later files and EDI) covers the transport for many ERPs.
3. **A conformance kit.** The project's catalogue of known integration failure patterns becomes executable scenarios that run against a real ERP instance and produce a capability profile for it.
4. **AI-drafted connectors, proven by the kit.** From an ERP's own API description and sample records, AI drafts the connector profile, the mapping and ERP-specific edge cases. Only what passes the conformance kit on the real system is trusted.

In this design, each capability carries an evidence level: *declared* by its author, *recorded* from a real system, or *verified* by the conformance kit. The connector contract is in development; the conformance kit and live connectors are on the roadmap.

## Where AI fits

AI is used at design time (understanding an ERP, proposing mappings, drafting connectors and edge cases) and at exception time (explaining incidents, drafting regression tests and fixes). It is never used to process individual records and never holds the authority to write to an ERP. Every AI feature is measured against a version without AI and is enabled by default only if it does better.

## High-level architecture

1. **Enterprise sources** supply records and events through heterogeneous interfaces.
2. **Source boundaries** validate response contracts and classify ambiguous outcomes.
3. **Integration core** protects coherent trusted state, field ownership and publication boundaries.
4. **Freshness Guardian** influences synchronization priorities within available capacity.
5. **ARFL** replays anomaly-derived cases offline to strengthen regression coverage.
6. **Operator visibility** surfaces evidence, incidents, and synchronization state.

## Evidence and scale claims

NeoWeave AI is an active engineering project. Its guarantees are verified today by automated tests on simulated sources, run on Windows and Linux for every change. It has not yet been connected to a live ERP. Synthetic queue admission, isolated test execution and targeted benchmarks are not production-scale ERP throughput: the goals of a 120-second end-to-end freshness target and of millions of records remain design goals until representative end-to-end evidence is published.

## Responsible public disclosure

The public materials intentionally omit provider adapters, internal state machines, SQL schemas, recovery algorithms, AI prompts, credentials, private API contracts, tenant data, and implementation details. Those remain in a separate private development repository.
