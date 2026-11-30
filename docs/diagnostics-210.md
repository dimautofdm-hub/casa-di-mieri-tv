# 2.1.0 Diagnostics

Open System TV > Launcher locale > Diagnostica, or select Diagnostica on packaged local launcher. Read-only Tizen SystemInfo APIs: getAvailableMemory/getTotalMemory, CPU load, MEMORY status, STORAGE internal capacity/free, public getAppsInfo visible/total count. Each async sample has a 3.5 s deadline; denied or invalid values show unavailable. User may explicitly save one local storage reference, compare only equal capacities, or clear reference. No automatic polling, no transfer of native metrics to HA, no root process enumeration, no device changes. Dashboard HA source count is not actual app inventory and may be stale. Public API results and controls require physical TV validation.

API: https://developer.samsung.com/smarttv/develop/api-references/tizen-web-device-api-references/systeminfo-api.html
