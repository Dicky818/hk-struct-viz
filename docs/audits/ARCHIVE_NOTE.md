# Historical Audit Artifacts Archive Note

Raw browser recordings (`.webm`), screenshots (`.png`), console/build logs (`.log`, `.exit`), and superseded run snapshots (~113 MB) from the `v0.16.x` remediation waves (`remediation-w2` through `remediation-w5`, `remediation-integrated`, and `pf-missing-bearing`) were archived in Git tag **`archive/audit-artifacts-v0.19`** prior to the `v0.20.0` Wave A cleanup.

- All markdown audit reports (`REPORT.md`, `v0.6.1/*.md`, `v0.7.0/*.md`) and every JSON fixture required by the Vitest regression suite remain in `docs/audits/` on `main`.
- To inspect any archived raw run artifact:
  ```bash
  git show archive/audit-artifacts-v0.19:<path>
  ```
