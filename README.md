<div align="center">

# NeoWeave AI

### Connect any ERP that has an API. AI drafts the integration; a deterministic engine proves it.

**AI does the integration engineering work that slows teams down. Nothing it proposes is trusted, published or written to an ERP until the engine has verified it.**

[Explore the project website](https://Khaled-NasrElDin.github.io/NeoWeave-AI-showcase/) · [Architecture overview](docs/architecture.svg) · [Technical overview](TECHNICAL_OVERVIEW.md) · [Updates](UPDATES.md)

</div>

---

## What is NeoWeave AI?

NeoWeave AI is an independently developed enterprise integration engine. It targets the parts of ERP integration that take the most engineering time and cause the most damage when they go wrong: understanding each customer's ERP, designing mappings, discovering edge cases, recovering from ambiguous failures, and proving that the data downstream systems see is correct.

The vision has two halves:

* **A verified core.** Readers only see accepted, immutable versions of business documents. Writes to an ERP leave only from an approved, exact-intent journal. When the outcome of a write is unknown, the engine looks it up before any retry instead of blindly sending it again. Every field has an owner that other sources cannot overwrite. Freshness is reported with evidence, never assumed.
* **AI where it removes engineering time, and only there.** AI drafts connectors, mappings and edge-case scenarios. The engine and a conformance kit prove them against the real system before anything is activated.

> **Project status:** active development. NeoWeave AI has not yet been connected to a live ERP. Everything listed under "Proven today" is verified by automated tests on simulated sources; the roadmap below shows how live proof will be added.

## Where AI is used, and where it is never used

| Integration bottleneck | AI role | Verification before it counts |
| --- | --- | --- |
| Understanding a new ERP and its customizations | Read the API description and sample records; explain objects in business terms | Read-only proposal |
| Mapping design | Propose mappings with their rationale | Deterministic preview and human review |
| Edge-case discovery | Generate ERP-specific scenarios | Only results observed on the real system count |
| Connector drafting for a new ERP | Draft a connector profile from the API description | Must pass the conformance kit |
| Failure triage | Explain an incident and draft a regression test and a fix | Replay check and human approval |
| Per-record synchronization | **Never AI** | Deterministic engine |
| Authority to write to an ERP | **Never AI** | Approval evidence and exact-intent journal |

## Proven today, and not yet

**Proven today** (automated tests on simulated sources, run on Windows and Linux with Python 3.11 to 3.13 for every change):
- Purchase-order readers only see accepted, immutable versions, including after an interrupted publication.
- Two linked sources keep their respective field ownership.
- An approved write whose acknowledgment is lost is reconciled by looking it up, not by blindly retrying.
- Freshness Guardian labels the evidence behind its freshness figures and is exercised in virtual-clock workloads.
- The Adaptive Reliability Feedback Loop (ARFL) turns captured failures into repeatable offline regression cases.
- The mapping assistant drafts and previews a mapping, then requires independent review before activation.

**Not yet proven:**
- Connection to a live ERP. The first connectors target free test systems (see the roadmap).
- Multi-host operation. The current engine runs on a single host.
- Live AI model performance. The assistant's default provider is a deterministic stand-in.
- A 120-second end-to-end freshness target, or millions of records under a representative workload. Both remain design goals.

Every public statement about NeoWeave maps to an entry in a private evidence ledger that records its status and proof.

## Roadmap

| Horizon | Focus | Status |
| --- | --- | --- |
| **Foundations** (Dec 2026 to mid-Jan 2027) | Honesty pass, evidence ledger and architecture map | ✅ Done |
| | Connector contract: one declared, validated description of what each ERP can do | 🔄 In progress |
| | Core consolidation around one verified read path | Planned |
| | Conformance kit: known failure patterns turned into tests every connector must pass | Planned |
| **Proven on real ERPs** (mid-Jan to May 2027) | Free test bench: ERPNext, Odoo, SAP S/4HANA sandbox (read), Microsoft Business Central | Planned |
| | Protocol adapters: REST, OData, JSON-RPC | Planned |
| | AI that earns its place: ERP understanding, mapping, edge-case discovery and connector drafting, each measured against a version without AI | Planned |
| **Platform** (later) | Multi-host engine, connector catalogue, safe access for AI agents | Depends on validation with real users |

The main measure of progress is **time to a verified integration**: how long it takes, from credentials for a new ERP object, to publish the first verified document and pass the applicable conformance scenarios on the live system.

## How it is built

NeoWeave is built with AI-assisted engineering under independent audit:
- one AI implements each work order as a separate pull request;
- a second AI audits every change against the project's invariants and evidence ledger, and can fix what it finds, while whoever writes code never approves it;
- the human product owner sets the scope and decides every merge.

## How the pieces fit together

![High-level architecture of NeoWeave AI](docs/architecture.svg)

The diagram is a **conceptual public overview**, not a representation of confidential implementation details.

## What this repository contains

- A product-facing overview of NeoWeave AI and its roadmap
- A high-level, non-sensitive architecture diagram
- A static website suitable for GitHub Pages
- A log of public updates ([UPDATES.md](UPDATES.md))

**It does not contain the private integration engine**: no source code, tests, schemas, mapping logic, recovery algorithms, AI prompts, configurations, tenant records or credentials.

## View the website

**https://Khaled-NasrElDin.github.io/NeoWeave-AI-showcase/**

## Project and intellectual property

The product, screenshots, documentation, and architecture descriptions are presented for informational and portfolio purposes. **No license to reuse or redistribute the content is granted by this repository.** Lack of a license does not prevent others from viewing or downloading public files, and does not revoke applicable legal exceptions.

For professional inquiries, reach out through my [LinkedIn profile](https://www.linkedin.com/in/khaled-nasreldin/).

---

*NeoWeave AI is an evolving engineering project. Public descriptions are intentionally separated from private implementation details.*
