<div align="center">

# NeoWeave AI

### ERP integration you can verify

**An integration engine that publishes only verified data, never retries a write blindly, keeps every field with its owner, and turns failures into regression tests. AI assists with mapping design, under human review.**

[**Try the interactive simulation**](https://Khaled-NasrElDin.github.io/NeoWeave-AI-showcase/demo.html) · [Project website](https://Khaled-NasrElDin.github.io/NeoWeave-AI-showcase/) · [Technical overview](TECHNICAL_OVERVIEW.md) · [Architecture](docs/architecture.svg)

</div>

---

## What is NeoWeave AI?

NeoWeave AI is an independently developed enterprise integration engine. It focuses on the cases that break ordinary ERP connectors: partial or inconsistent data, writes whose outcome is unknown, several systems disagreeing about the same record, limited API capacity, and responses that report success while carrying an error.

> All functions below are verified by the engine's automated test suite on simulated ERP sources. The engine has not yet been connected to a live ERP.

## Functions you can try

The [interactive simulation](https://Khaled-NasrElDin.github.io/NeoWeave-AI-showcase/demo.html) runs in your browser and walks through each function step by step, with synthetic data.

| Function | What it guarantees |
| --- | --- |
| **Verified publication** | Downstream systems only see complete, accepted versions of a document. An incomplete update or a crash during publication never exposes partial data. |
| **Safe write-back** | Writes to an ERP leave only from an approved, recorded intent. When the ERP does not answer, the engine looks the operation up before any retry instead of resending on a guess. This guarantee holds where the ERP supports looking an operation up. |
| **Field ownership** | Every field has one owning system. A system that does not own a field cannot overwrite it; values computed by the platform stay separate from ERP data and are never written back. |
| **Freshness Guardian** | Under limited API capacity, the stalest data is processed first and background work is reduced. Every freshness figure states its evidence, and untrustworthy timestamps are reported as "unavailable" instead of invented numbers. |
| **Learning from failures (ARFL)** | An unexpected ERP response is captured, anonymized and turned into a repeatable regression test, replayed offline and promoted by a person. The engine never changes its own code. |
| **AI-assisted mapping** | The assistant profiles a source and drafts a field mapping with its reasoning. Drafts are previewed and approved by an independent reviewer before activation; no model runs per record. |

## Stack

| Layer | Technology |
| --- | --- |
| Reliability core | Python 3.11 to 3.13, standard library only |
| Storage | SQLite durable store with crash-safe publication |
| API layer | FastAPI, Pydantic v2, SQLAlchemy 2, Uvicorn, HTTPX |
| AI assistance | Provider-agnostic mapping assistant; deterministic stand-in by default, optional external model provider off by default |
| Operator console | HTML, CSS, vanilla JavaScript |
| Quality | pytest regression suite of several hundred tests, including crash-recovery tests in separate processes; GitHub Actions on Ubuntu and Windows, Python 3.11, 3.12 and 3.13, for every change |

## How the pieces fit together

![High-level architecture of NeoWeave AI](docs/architecture.svg)

The diagram is a **conceptual public overview**, not a representation of confidential implementation details.

## What this repository contains

- A product overview of NeoWeave AI and its technology
- A browser-based simulation of the engine's verified behaviors, written for this showcase
- A high-level, non-sensitive architecture diagram
- A static website suitable for GitHub Pages

**It does not contain the private integration engine**: no engine source code, tests, schemas, mapping logic, recovery algorithms, AI prompts, configurations, tenant records or credentials. The simulation is a simplified illustration, not engine code.

## Project and intellectual property

The product, screenshots, documentation, simulation and architecture descriptions are presented for informational and portfolio purposes. **No license to reuse or redistribute the content is granted by this repository.** Lack of a license does not prevent others from viewing or downloading public files, and does not revoke applicable legal exceptions.

For professional inquiries, reach out through my [LinkedIn profile](https://www.linkedin.com/in/khaled-nasreldin/).
