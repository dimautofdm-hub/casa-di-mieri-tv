# Privileged launcher compatibility checkpoint

Date: 2026-11-30

## Current evidence
- Target platform: Samsung QN800B, Tizen 6.5, T-OSCPBDEUC-1722.1.
- Vetro 0.7.3 app-only runs and exposes its diagnostic dashboard. This build intentionally omits the privileged integration; a disconnected root agent is expected and is not evidence that the full package would fail.
- The upstream Q60B 1722.1 report describes failed root on 0.7.2; the maintainer requested a fresh 0.7.3 test on 2026-11-30. QN90B 1722.1 also has an open failure report.
- No verified successful root and recovery procedure for the exact target firmware has been established.
- References: https://github.com/andrearicci93/vetro/issues/319 ; https://github.com/andrearicci93/vetro/issues/329 ; https://github.com/andrearicci93/vetro ; https://github.com/chris-ritsen/samsung-tv-root/blob/master/docs/user/COMPATIBILITY.md

## Release boundary
Keep Casa Di Mieri TV 1.9.2 and the current diagnostic package independent. No automatic root attempt, firmware downgrade, startup flag changes, developer-mode host changes, system package removal, or disabling of original Samsung Home.

## Acceptance gates
1. Confirm upstream evidence for the exact model and firmware family, or an explicitly supported reversible diagnostic procedure.
2. Identify a documented rollback and recovery method before testing privileged integration; preserve the working developer connection and launcher installation.
3. Validate diagnostic connectivity and application stability without changing Samsung Home or the remote.
4. Only after a verified compatible privileged integration: validate read-only status, then evaluate launcher integration separately and test rollback.
5. Keep system-level features optional. The ordinary launcher must continue working without Vetro or root.

Raw device reports are intentionally not included here. This checkpoint is documentation only; it does not deploy or execute anything on the television.
