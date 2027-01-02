---
description: Tooling and safety guardrails for HKStructViz (Archify on-demand, Graphify code-only AST, and structural calculation/provenance exemptions).
---

# HKStructViz Tooling & Safety Guardrails

- **Archify on-demand only**: `[archify explainer: on-demand]` and `[archify pr: on-demand]`. Run via standalone CLI only when explicitly requested.
- **Graphify code AST only**: Use `graphify` (`graphifyy`) strictly on demand for TypeScript/Python cross-module impact queries (`graphify-out/` stays gitignored). Never use `graphify[pdf]` on HK BD CoP or RC lecture PDFs (tables, equations, and structural diagrams degrade).
- **Structural safety & provenance exemption**: When running `ponytail-review`, `ponytail-audit`, or `metric-loop`, never use `shortcut:` deferrals, strip `TraceableResult` provenance metadata/unit types, or relax HK BD CoP verification test matrices. Reserve `metric-loop` strictly for objective performance/bundle metrics (`scripts/check_startup_budget.mjs`) with zero calculation regression.
