# 1.9.4 – System TV hotfix

The 1.9.3 diagnostic view had a script outside the main closure and missing entities in the filtered state subscription. The update moves rendering into the existing closure, registers all six entities, refreshes on page entry, state events and connection changes, and adds the view to remote navigation. No extra polling timer. Online/offline rendering tested with mock HA states; JavaScript syntax checked. Actual visual TV verification pending. Firmware unchanged; CPU/RAM and Vetro service telemetry remain unconnected. The 1.9.3 and 1.9.2 HTML files remain intact.
